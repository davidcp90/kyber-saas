"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrganizationsService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const prisma_service_1 = require("../prisma/prisma.service");
let OrganizationsService = class OrganizationsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async generateSlug(name) {
        let base = name
            .toLowerCase()
            .replace(/\s+/g, '-')
            .replace(/[^a-z0-9-]/g, '')
            .slice(0, 48);
        if (base.length < 2)
            base = 'org-' + base;
        let slug = base;
        let attempt = 0;
        while (true) {
            const existing = await this.prisma.organization.findUnique({
                where: { slug },
            });
            if (!existing)
                return slug;
            attempt++;
            const suffix = `-${attempt}`;
            slug = base.slice(0, 48 - suffix.length) + suffix;
        }
    }
    async createOrganization(userId, dto) {
        const slug = dto.slug ?? (await this.generateSlug(dto.name));
        const existingSlug = await this.prisma.organization.findUnique({
            where: { slug },
        });
        if (existingSlug) {
            throw new common_1.ConflictException({ error: 'SLUG_TAKEN' });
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
    async getActiveOrg(orgId, membership) {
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
    async updateOrg(orgId, dto) {
        if (dto.slug) {
            const existing = await this.prisma.organization.findUnique({
                where: { slug: dto.slug },
            });
            if (existing && existing.id !== orgId) {
                throw new common_1.ConflictException({ error: 'SLUG_TAKEN' });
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
    async deleteOrg(orgId) {
        await this.prisma.organization.delete({ where: { id: orgId } });
        return { success: true };
    }
    async switchOrg(userId, organizationId) {
        const membership = await this.prisma.organizationMember.findUnique({
            where: {
                organizationId_userId: { organizationId, userId },
            },
        });
        if (!membership) {
            throw new common_1.ForbiddenException({ error: 'NOT_A_MEMBER' });
        }
        await this.prisma.user.update({
            where: { id: userId },
            data: { activeOrganizationId: organizationId },
        });
        return { success: true };
    }
    async listMyOrgsForUser(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { activeOrganizationId: true },
        });
        return this.listMyOrgs(userId, user?.activeOrganizationId ?? null);
    }
    async listMyOrgs(userId, activeOrganizationId) {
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
    async listMembers(orgId) {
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
    async changeMemberRole(orgId, targetUserId, role, callerUserId) {
        if (targetUserId === callerUserId && role === 'MEMBER') {
            const adminCount = await this.prisma.organizationMember.count({
                where: { organizationId: orgId, role: 'ADMIN' },
            });
            if (adminCount <= 1) {
                throw new common_1.BadRequestException({ error: 'LAST_ADMIN' });
            }
        }
        const member = await this.prisma.organizationMember.findUnique({
            where: { organizationId_userId: { organizationId: orgId, userId: targetUserId } },
        });
        if (!member)
            throw new common_1.NotFoundException({ error: 'MEMBER_NOT_FOUND' });
        return this.prisma.organizationMember.update({
            where: { organizationId_userId: { organizationId: orgId, userId: targetUserId } },
            data: { role },
        });
    }
    async removeMember(orgId, targetUserId, callerUserId, callerRole) {
        if (callerRole !== 'ADMIN' && targetUserId !== callerUserId) {
            throw new common_1.ForbiddenException({ error: 'INSUFFICIENT_ROLE' });
        }
        const targetMembership = await this.prisma.organizationMember.findUnique({
            where: { organizationId_userId: { organizationId: orgId, userId: targetUserId } },
        });
        if (!targetMembership)
            throw new common_1.NotFoundException({ error: 'MEMBER_NOT_FOUND' });
        if (targetMembership.role === 'ADMIN') {
            const adminCount = await this.prisma.organizationMember.count({
                where: { organizationId: orgId, role: 'ADMIN' },
            });
            if (adminCount <= 1) {
                throw new common_1.BadRequestException({ error: 'LAST_ADMIN' });
            }
        }
        await this.prisma.organizationMember.delete({
            where: { organizationId_userId: { organizationId: orgId, userId: targetUserId } },
        });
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
    async listInvites(orgId) {
        return this.prisma.organizationInvite.findMany({
            where: {
                organizationId: orgId,
                acceptedAt: null,
                expiresAt: { gt: new Date() },
            },
            orderBy: { createdAt: 'desc' },
        });
    }
    async createInvite(orgId, dto) {
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const recentCount = await this.prisma.organizationInvite.count({
            where: {
                organizationId: orgId,
                createdAt: { gt: oneHourAgo },
            },
        });
        if (recentCount >= 10) {
            throw new common_1.BadRequestException({ error: 'INVITE_RATE_LIMIT' });
        }
        const existingInvite = await this.prisma.organizationInvite.findFirst({
            where: {
                organizationId: orgId,
                invitedEmail: dto.email.toLowerCase(),
                acceptedAt: null,
                expiresAt: { gt: new Date() },
            },
        });
        if (existingInvite) {
            throw new common_1.ConflictException({ error: 'INVITE_ALREADY_PENDING' });
        }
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
                throw new common_1.ConflictException({ error: 'ALREADY_A_MEMBER' });
            }
        }
        const token = (0, crypto_1.randomBytes)(24).toString('base64url');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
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
    async revokeInvite(orgId, inviteId) {
        const invite = await this.prisma.organizationInvite.findFirst({
            where: { id: inviteId, organizationId: orgId },
        });
        if (!invite)
            throw new common_1.NotFoundException({ error: 'INVITE_NOT_FOUND' });
        await this.prisma.organizationInvite.delete({ where: { id: inviteId } });
        return { success: true };
    }
    async getInviteByToken(token) {
        const invite = await this.prisma.organizationInvite.findUnique({
            where: { token },
            include: { organization: { select: { name: true } } },
        });
        if (!invite)
            throw new common_1.NotFoundException({ error: 'INVITE_NOT_FOUND' });
        return invite;
    }
    async acceptInvite(token, userId, userEmail) {
        const invite = await this.prisma.organizationInvite.findUnique({
            where: { token },
        });
        if (!invite)
            throw new common_1.NotFoundException({ error: 'INVITE_NOT_FOUND' });
        if (invite.acceptedAt)
            throw new common_1.BadRequestException({ error: 'INVITE_ALREADY_USED' });
        if (invite.expiresAt < new Date()) {
            throw new common_1.BadRequestException({ error: 'INVITE_EXPIRED' });
        }
        if (invite.invitedEmail !== userEmail.toLowerCase()) {
            throw new common_1.ForbiddenException({ error: 'EMAIL_MISMATCH' });
        }
        const existing = await this.prisma.organizationMember.findUnique({
            where: {
                organizationId_userId: {
                    organizationId: invite.organizationId,
                    userId,
                },
            },
        });
        if (existing)
            throw new common_1.ConflictException({ error: 'ALREADY_A_MEMBER' });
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
};
exports.OrganizationsService = OrganizationsService;
exports.OrganizationsService = OrganizationsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], OrganizationsService);
//# sourceMappingURL=organizations.service.js.map