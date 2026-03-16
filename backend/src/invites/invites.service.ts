import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InvitesService {
  constructor(private prisma: PrismaService) {}

  async getInviteByToken(token: string) {
    const invite = await this.prisma.organizationInvite.findUnique({
      where: { token },
      include: { organization: { select: { name: true } } },
    });
    if (!invite) throw new NotFoundException({ error: 'INVITE_NOT_FOUND' });

    return {
      id: invite.id,
      organizationId: invite.organizationId,
      organizationName: invite.organization.name,
      invitedEmail: invite.invitedEmail,
      expiresAt: invite.expiresAt,
      acceptedAt: invite.acceptedAt,
      alreadyAccepted: !!invite.acceptedAt,
      expired: invite.expiresAt < new Date(),
    };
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
