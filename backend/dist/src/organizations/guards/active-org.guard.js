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
exports.ActiveOrgGuard = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
const auth_1 = require("../../auth/auth");
let ActiveOrgGuard = class ActiveOrgGuard {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async canActivate(context) {
        const req = context.switchToHttp().getRequest();
        const session = await auth_1.auth.api.getSession({ headers: req.headers });
        if (!session)
            throw new common_1.ForbiddenException({ error: 'NOT_AUTHENTICATED' });
        const user = await this.prisma.user.findUnique({
            where: { id: session.user.id },
            select: { activeOrganizationId: true },
        });
        if (!user?.activeOrganizationId) {
            throw new common_1.ForbiddenException({ error: 'NO_ACTIVE_ORG' });
        }
        const membership = await this.prisma.organizationMember.findUnique({
            where: {
                organizationId_userId: {
                    organizationId: user.activeOrganizationId,
                    userId: session.user.id,
                },
            },
            include: { organization: true },
        });
        if (!membership)
            throw new common_1.ForbiddenException({ error: 'NO_ACTIVE_ORG' });
        req.session = session;
        req.activeOrg = membership.organization;
        req.membership = membership;
        return true;
    }
};
exports.ActiveOrgGuard = ActiveOrgGuard;
exports.ActiveOrgGuard = ActiveOrgGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ActiveOrgGuard);
//# sourceMappingURL=active-org.guard.js.map