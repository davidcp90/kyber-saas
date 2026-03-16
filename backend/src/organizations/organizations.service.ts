import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { CreateInviteDto } from './dto/create-invite.dto';

@Injectable()
export class OrganizationsService {
  constructor(private prisma: PrismaService) {}

  private async generateSlug(name: string): Promise<string> {
    let base = name
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .slice(0, 48);

    if (base.length < 2) base = 'org-' + base;

    let slug = base;
    let attempt = 0;

    while (true) {
      const existing = await this.prisma.organization.findUnique({
        where: { slug },
      });
      if (!existing) return slug;
      attempt++;
      const suffix = `-${attempt}`;
      slug = base.slice(0, 48 - suffix.length) + suffix;
    }
  }

  async createOrganization(userId: string, dto: CreateOrganizationDto) {
    const slug = dto.slug ?? (await this.generateSlug(dto.name));

    const existingSlug = await this.prisma.organization.findUnique({
      where: { slug },
    });
    if (existingSlug) {
      throw new ConflictException({ error: 'SLUG_TAKEN' });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeOrganizationId: true },
    });

    const org = await this.prisma.organization.create({
      data: {
        name: dto.name,
        slug,
        members: {
          create: {
            userId,
            role: 'ADMIN',
          },
        },
      },
    });

    if (!user?.activeOrganizationId) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { activeOrganizationId: org.id },
      });
    }

    return org;
  }

  async getActiveOrg(orgId: string, membership: any) {
    const memberCount = await this.prisma.organizationMember.count({
      where: { organizationId: orgId },
    });

    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
    });

    return {
      ...org,
      role: membership.role,
      memberCount,
    };
  }

  async updateOrg(orgId: string, dto: UpdateOrganizationDto) {
    if (dto.slug) {
      const existing = await this.prisma.organization.findUnique({
        where: { slug: dto.slug },
      });
      if (existing && existing.id !== orgId) {
        throw new ConflictException({ error: 'SLUG_TAKEN' });
      }
    }

    return this.prisma.organization.update({
      where: { id: orgId },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.slug && { slug: dto.slug }),
      },
    });
  }

  async deleteOrg(orgId: string) {
    await this.prisma.organization.delete({ where: { id: orgId } });
    return { success: true };
  }

  async switchOrg(userId: string, organizationId: string) {
    const membership = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: { organizationId, userId },
      },
    });
    if (!membership) {
      throw new ForbiddenException({ error: 'NOT_A_MEMBER' });
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { activeOrganizationId: organizationId },
    });

    return { success: true };
  }

  async listMyOrgsForUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeOrganizationId: true },
    });
    return this.listMyOrgs(userId, user?.activeOrganizationId ?? null);
  }

  async listMyOrgs(userId: string, activeOrganizationId: string | null) {
    const memberships = await this.prisma.organizationMember.findMany({
      where: { userId },
      include: { organization: true },
      orderBy: { createdAt: 'asc' },
    });

    return memberships.map((m) => ({
      id: m.organization.id,
      name: m.organization.name,
      slug: m.organization.slug,
      role: m.role,
      isActive: m.organization.id === activeOrganizationId,
    }));
  }

  async listMembers(orgId: string) {
    const members = await this.prisma.organizationMember.findMany({
      where: { organizationId: orgId },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'asc' },
    });

    return members.map((m) => ({
      userId: m.userId,
      name: m.user.name,
      email: m.user.email,
      role: m.role,
      joinedAt: m.createdAt,
    }));
  }

  async changeMemberRole(
    orgId: string,
    targetUserId: string,
    role: 'ADMIN' | 'MEMBER',
    callerUserId: string,
  ) {
    if (targetUserId === callerUserId && role === 'MEMBER') {
      const adminCount = await this.prisma.organizationMember.count({
        where: { organizationId: orgId, role: 'ADMIN' },
      });
      if (adminCount <= 1) {
        throw new BadRequestException({ error: 'LAST_ADMIN' });
      }
    }

    const member = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId: targetUserId } },
    });
    if (!member) throw new NotFoundException({ error: 'MEMBER_NOT_FOUND' });

    return this.prisma.organizationMember.update({
      where: { organizationId_userId: { organizationId: orgId, userId: targetUserId } },
      data: { role },
    });
  }

  async removeMember(
    orgId: string,
    targetUserId: string,
    callerUserId: string,
    callerRole: string,
  ) {
    // Non-admin can only leave (remove themselves)
    if (callerRole !== 'ADMIN' && targetUserId !== callerUserId) {
      throw new ForbiddenException({ error: 'INSUFFICIENT_ROLE' });
    }

    const targetMembership = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId: targetUserId } },
    });
    if (!targetMembership) throw new NotFoundException({ error: 'MEMBER_NOT_FOUND' });

    // Guard: cannot remove last admin
    if (targetMembership.role === 'ADMIN') {
      const adminCount = await this.prisma.organizationMember.count({
        where: { organizationId: orgId, role: 'ADMIN' },
      });
      if (adminCount <= 1) {
        throw new BadRequestException({ error: 'LAST_ADMIN' });
      }
    }

    await this.prisma.organizationMember.delete({
      where: { organizationId_userId: { organizationId: orgId, userId: targetUserId } },
    });

    // If removed user has this org as active, clear it
    const removedUser = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { activeOrganizationId: true },
    });
    if (removedUser?.activeOrganizationId === orgId) {
      const nextMembership = await this.prisma.organizationMember.findFirst({
        where: { userId: targetUserId },
        orderBy: { createdAt: 'asc' },
      });
      await this.prisma.user.update({
        where: { id: targetUserId },
        data: { activeOrganizationId: nextMembership?.organizationId ?? null },
      });
    }

    return { success: true };
  }

  async listInvites(orgId: string) {
    return this.prisma.organizationInvite.findMany({
      where: {
        organizationId: orgId,
        acceptedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createInvite(orgId: string, dto: CreateInviteDto) {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentCount = await this.prisma.organizationInvite.count({
      where: {
        organizationId: orgId,
        createdAt: { gt: oneHourAgo },
      },
    });
    if (recentCount >= 10) {
      throw new BadRequestException({ error: 'INVITE_RATE_LIMIT' });
    }

    // Check for existing pending invite for this email
    const existingInvite = await this.prisma.organizationInvite.findFirst({
      where: {
        organizationId: orgId,
        invitedEmail: dto.email.toLowerCase(),
        acceptedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (existingInvite) {
      throw new ConflictException({ error: 'INVITE_ALREADY_PENDING' });
    }

    // Check if already a member
    const alreadyMember = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      select: { id: true },
    });
    if (alreadyMember) {
      const membership = await this.prisma.organizationMember.findUnique({
        where: {
          organizationId_userId: {
            organizationId: orgId,
            userId: alreadyMember.id,
          },
        },
      });
      if (membership) {
        throw new ConflictException({ error: 'ALREADY_A_MEMBER' });
      }
    }

    const token = randomBytes(24).toString('base64url');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const invite = await this.prisma.organizationInvite.create({
      data: {
        organizationId: orgId,
        invitedEmail: dto.email.toLowerCase(),
        token,
        expiresAt,
      },
    });

    const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:4321';
    const inviteUrl = `${frontendUrl}/invites/${token}`;
    console.log(`[INVITE] ${dto.email} -> ${inviteUrl}`);

    return { invite, inviteUrl };
  }

  async revokeInvite(orgId: string, inviteId: string) {
    const invite = await this.prisma.organizationInvite.findFirst({
      where: { id: inviteId, organizationId: orgId },
    });
    if (!invite) throw new NotFoundException({ error: 'INVITE_NOT_FOUND' });

    await this.prisma.organizationInvite.delete({ where: { id: inviteId } });
    return { success: true };
  }

  async getInviteByToken(token: string) {
    const invite = await this.prisma.organizationInvite.findUnique({
      where: { token },
      include: { organization: { select: { name: true } } },
    });
    if (!invite) throw new NotFoundException({ error: 'INVITE_NOT_FOUND' });
    return invite;
  }

  async acceptInvite(token: string, userId: string, userEmail: string) {
    const invite = await this.prisma.organizationInvite.findUnique({
      where: { token },
    });
    if (!invite) throw new NotFoundException({ error: 'INVITE_NOT_FOUND' });
    if (invite.acceptedAt) throw new BadRequestException({ error: 'INVITE_ALREADY_USED' });
    if (invite.expiresAt < new Date()) {
      throw new BadRequestException({ error: 'INVITE_EXPIRED' });
    }
    if (invite.invitedEmail !== userEmail.toLowerCase()) {
      throw new ForbiddenException({ error: 'EMAIL_MISMATCH' });
    }

    // Check if already a member
    const existing = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId: invite.organizationId,
          userId,
        },
      },
    });
    if (existing) throw new ConflictException({ error: 'ALREADY_A_MEMBER' });

    await this.prisma.organizationMember.create({
      data: {
        organizationId: invite.organizationId,
        userId,
        role: 'MEMBER',
      },
    });

    await this.prisma.organizationInvite.update({
      where: { token },
      data: { acceptedAt: new Date() },
    });

    // Set as active org if user has none
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { activeOrganizationId: true },
    });
    if (!user?.activeOrganizationId) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { activeOrganizationId: invite.organizationId },
      });
    }

    return { success: true };
  }
}
