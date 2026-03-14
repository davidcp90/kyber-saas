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
exports.SettingsController = void 0;
const common_1 = require("@nestjs/common");
const throttler_1 = require("@nestjs/throttler");
const auth_1 = require("../auth/auth");
const settings_service_1 = require("./settings.service");
const update_profile_dto_1 = require("./dto/update-profile.dto");
const update_email_dto_1 = require("./dto/update-email.dto");
const update_password_dto_1 = require("./dto/update-password.dto");
const update_notifications_dto_1 = require("./dto/update-notifications.dto");
const delete_account_dto_1 = require("./dto/delete-account.dto");
function getSessionToken(req) {
    const cookie = req.headers?.cookie ?? '';
    const match = cookie.match(/better-auth\.session_token=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}
let SettingsController = class SettingsController {
    settingsService;
    constructor(settingsService) {
        this.settingsService = settingsService;
    }
    async resolveSession(req) {
        const session = await auth_1.auth.api.getSession({ headers: req.headers });
        if (!session)
            throw new common_1.UnauthorizedException();
        return session;
    }
    async getMe(req) {
        const session = await this.resolveSession(req);
        return this.settingsService.getMe(session.user.id);
    }
    async updateProfile(req, dto) {
        const session = await this.resolveSession(req);
        return this.settingsService.updateProfile(session.user.id, dto);
    }
    async updateEmail(req, dto) {
        const session = await this.resolveSession(req);
        return this.settingsService.updateEmail(session.user.id, dto);
    }
    async updatePassword(req, dto) {
        const session = await this.resolveSession(req);
        const currentSessionToken = getSessionToken(req);
        return this.settingsService.updatePassword(session.user.id, currentSessionToken, dto);
    }
    async updateNotifications(req, dto) {
        const session = await this.resolveSession(req);
        return this.settingsService.updateNotifications(session.user.id, dto);
    }
    async deleteAccount(req, dto) {
        const session = await this.resolveSession(req);
        return this.settingsService.deleteAccount(session.user.id, dto);
    }
};
exports.SettingsController = SettingsController;
__decorate([
    (0, common_1.Get)('me'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SettingsController.prototype, "getMe", null);
__decorate([
    (0, common_1.Patch)('profile'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, update_profile_dto_1.UpdateProfileDto]),
    __metadata("design:returntype", Promise)
], SettingsController.prototype, "updateProfile", null);
__decorate([
    (0, throttler_1.Throttle)({ default: { ttl: 60000, limit: 5 } }),
    (0, common_1.Patch)('email'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, update_email_dto_1.UpdateEmailDto]),
    __metadata("design:returntype", Promise)
], SettingsController.prototype, "updateEmail", null);
__decorate([
    (0, throttler_1.Throttle)({ default: { ttl: 60000, limit: 5 } }),
    (0, common_1.Patch)('password'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, update_password_dto_1.UpdatePasswordDto]),
    __metadata("design:returntype", Promise)
], SettingsController.prototype, "updatePassword", null);
__decorate([
    (0, common_1.Patch)('notifications'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, update_notifications_dto_1.UpdateNotificationsDto]),
    __metadata("design:returntype", Promise)
], SettingsController.prototype, "updateNotifications", null);
__decorate([
    (0, throttler_1.Throttle)({ default: { ttl: 60000, limit: 3 } }),
    (0, common_1.Delete)('account'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, delete_account_dto_1.DeleteAccountDto]),
    __metadata("design:returntype", Promise)
], SettingsController.prototype, "deleteAccount", null);
exports.SettingsController = SettingsController = __decorate([
    (0, common_1.Controller)('api/v1/settings'),
    (0, common_1.UsePipes)(new common_1.ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })),
    __metadata("design:paramtypes", [settings_service_1.SettingsService])
], SettingsController);
//# sourceMappingURL=settings.controller.js.map