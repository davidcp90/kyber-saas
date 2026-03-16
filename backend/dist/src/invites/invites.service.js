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
exports.InvitesService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
let InvitesService = class InvitesService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getInviteByToken(token) {
        const invite = await this.prisma.organizationInvite.findUnique({
            where: { token },
            include: { organization: { select: { name: true } } },
        });
        if (!invite)
            throw new common_1.NotFoundException({ error: 'INVITE_NOT_FOUND' });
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
exports.InvitesService = InvitesService;
exports.InvitesService = InvitesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], InvitesService);
//# sourceMappingURL=invites.service.js.map