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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrganizationsController = void 0;
const common_1 = require("@nestjs/common");
const auth_1 = require("../auth/auth");
const organizations_service_1 = require("./organizations.service");
const active_org_guard_1 = require("./guards/active-org.guard");
const org_admin_guard_1 = require("./guards/org-admin.guard");
const create_organization_dto_1 = require("./dto/create-organization.dto");
const update_organization_dto_1 = require("./dto/update-organization.dto");
const switch_organization_dto_1 = require("./dto/switch-organization.dto");
const create_invite_dto_1 = require("./dto/create-invite.dto");
const change_role_dto_1 = require("./dto/change-role.dto");
let OrganizationsController = class OrganizationsController {
    organizationsService;
    constructor(organizationsService) {
        this.organizationsService = organizationsService;
    }
    async resolveSession(req) {
        const session = await auth_1.auth.api.getSession({ headers: req.headers });
        if (!session)
            throw new common_1.UnauthorizedException();
        return session;
    }
    async createOrganization(req, dto) {
        const session = await this.resolveSession(req);
        return this.organizationsService.createOrganization(session.user.id, dto);
    }
    async getActiveOrg(req) {
        return this.organizationsService.getActiveOrg(req.activeOrg.id, req.membership);
    }
    async updateOrg(req, dto) {
        return this.organizationsService.updateOrg(req.activeOrg.id, dto);
    }
    async deleteOrg(req) {
        return this.organizationsService.deleteOrg(req.activeOrg.id);
    }
    async switchOrg(req, dto) {
        const session = await this.resolveSession(req);
        return this.organizationsService.switchOrg(session.user.id, dto.organizationId);
    }
    async listMyOrgs(req) {
        const session = await this.resolveSession(req);
        return this.organizationsService.listMyOrgsForUser(session.user.id);
    }
    async listMembers(req) {
        return this.organizationsService.listMembers(req.activeOrg.id);
    }
    async changeMemberRole(req, targetUserId, dto) {
        return this.organizationsService.changeMemberRole(req.activeOrg.id, targetUserId, dto.role, req.session.user.id);
    }
    async removeMember(req, targetUserId) {
        return this.organizationsService.removeMember(req.activeOrg.id, targetUserId, req.session.user.id, req.membership.role);
    }
    async listInvites(req) {
        return this.organizationsService.listInvites(req.activeOrg.id);
    }
    async createInvite(req, dto) {
        return this.organizationsService.createInvite(req.activeOrg.id, dto);
    }
    async revokeInvite(req, inviteId) {
        return this.organizationsService.revokeInvite(req.activeOrg.id, inviteId);
    }
};
exports.OrganizationsController = OrganizationsController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_organization_dto_1.CreateOrganizationDto]),
    __metadata("design:returntype", Promise)
], OrganizationsController.prototype, "createOrganization", null);
__decorate([
    (0, common_1.Get)('me'),
    (0, common_1.UseGuards)(active_org_guard_1.ActiveOrgGuard),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OrganizationsController.prototype, "getActiveOrg", null);
__decorate([
    (0, common_1.Patch)('me'),
    (0, common_1.UseGuards)(org_admin_guard_1.OrgAdminGuard),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, update_organization_dto_1.UpdateOrganizationDto]),
    __metadata("design:returntype", Promise)
], OrganizationsController.prototype, "updateOrg", null);
__decorate([
    (0, common_1.Delete)('me'),
    (0, common_1.UseGuards)(org_admin_guard_1.OrgAdminGuard),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OrganizationsController.prototype, "deleteOrg", null);
__decorate([
    (0, common_1.Post)('switch'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, switch_organization_dto_1.SwitchOrganizationDto]),
    __metadata("design:returntype", Promise)
], OrganizationsController.prototype, "switchOrg", null);
__decorate([
    (0, common_1.Get)('mine'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OrganizationsController.prototype, "listMyOrgs", null);
__decorate([
    (0, common_1.Get)('me/members'),
    (0, common_1.UseGuards)(active_org_guard_1.ActiveOrgGuard),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OrganizationsController.prototype, "listMembers", null);
__decorate([
    (0, common_1.Patch)('me/members/:userId'),
    (0, common_1.UseGuards)(org_admin_guard_1.OrgAdminGuard),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('userId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, change_role_dto_1.ChangeRoleDto]),
    __metadata("design:returntype", Promise)
], OrganizationsController.prototype, "changeMemberRole", null);
__decorate([
    (0, common_1.Delete)('me/members/:userId'),
    (0, common_1.UseGuards)(active_org_guard_1.ActiveOrgGuard),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], OrganizationsController.prototype, "removeMember", null);
__decorate([
    (0, common_1.Get)('me/invites'),
    (0, common_1.UseGuards)(org_admin_guard_1.OrgAdminGuard),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OrganizationsController.prototype, "listInvites", null);
__decorate([
    (0, common_1.Post)('me/invites'),
    (0, common_1.UseGuards)(org_admin_guard_1.OrgAdminGuard),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_invite_dto_1.CreateInviteDto]),
    __metadata("design:returntype", Promise)
], OrganizationsController.prototype, "createInvite", null);
__decorate([
    (0, common_1.Delete)('me/invites/:inviteId'),
    (0, common_1.UseGuards)(org_admin_guard_1.OrgAdminGuard),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('inviteId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], OrganizationsController.prototype, "revokeInvite", null);
exports.OrganizationsController = OrganizationsController = __decorate([
    (0, common_1.Controller)('api/v1/organizations'),
    (0, common_1.UsePipes)(new common_1.ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })),
    __metadata("design:paramtypes", [organizations_service_1.OrganizationsService])
], OrganizationsController);
//# sourceMappingURL=organizations.controller.js.map