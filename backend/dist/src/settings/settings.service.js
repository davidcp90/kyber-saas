"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettingsService = void 0;
const common_1 = require("@nestjs/common");
const bcrypt = __importStar(require("bcryptjs"));
const prisma_service_1 = require("../prisma/prisma.service");
let SettingsService = class SettingsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getMe(userId) {
        const user = await this.prisma.user.findUniqueOrThrow({
            where: { id: userId },
            select: { id: true, name: true, email: true, image: true, createdAt: true },
        });
        const preferences = await this.prisma.userPreferences.upsert({
            where: { userId },
            create: { userId },
            update: {},
            select: {
                emailMarketing: true,
                emailProductUpdates: true,
                emailSecurityAlerts: true,
            },
        });
        return { user, preferences };
    }
    async updateProfile(userId, dto) {
        if (dto.name === undefined && dto.image === undefined) {
            throw new common_1.BadRequestException('At least one field (name or image) must be provided');
        }
        const data = {};
        if (dto.name !== undefined)
            data.name = dto.name;
        if (dto.image !== undefined)
            data.image = dto.image;
        return this.prisma.user.update({
            where: { id: userId },
            data,
            select: { id: true, name: true, image: true },
        });
    }
    async updateEmail(userId, dto) {
        const user = await this.prisma.user.findUniqueOrThrow({
            where: { id: userId },
            select: { email: true },
        });
        if (user.email === dto.newEmail) {
            throw new common_1.BadRequestException('New email must be different from current email');
        }
        const account = await this.prisma.account.findFirst({
            where: { userId, providerId: 'credential' },
            select: { password: true },
        });
        if (!account?.password) {
            throw new common_1.UnauthorizedException('No credential account found');
        }
        const passwordValid = await bcrypt.compare(dto.currentPassword, account.password);
        if (!passwordValid) {
            throw new common_1.UnauthorizedException('Current password is incorrect');
        }
        const existing = await this.prisma.user.findUnique({
            where: { email: dto.newEmail },
            select: { id: true },
        });
        if (existing) {
            throw new common_1.ConflictException('Email is already in use');
        }
        const updated = await this.prisma.user.update({
            where: { id: userId },
            data: { email: dto.newEmail },
            select: { email: true },
        });
        return { email: updated.email };
    }
    async updatePassword(userId, currentSessionToken, dto) {
        if (dto.newPassword !== dto.confirmPassword) {
            throw new common_1.BadRequestException('Passwords do not match');
        }
        const account = await this.prisma.account.findFirst({
            where: { userId, providerId: 'credential' },
            select: { id: true, password: true },
        });
        if (!account?.password) {
            throw new common_1.UnauthorizedException('No credential account found');
        }
        const passwordValid = await bcrypt.compare(dto.currentPassword, account.password);
        if (!passwordValid) {
            throw new common_1.UnauthorizedException('Current password is incorrect');
        }
        const hash = await bcrypt.hash(dto.newPassword, 10);
        await this.prisma.account.update({
            where: { id: account.id },
            data: { password: hash },
        });
        await this.prisma.session.deleteMany({
            where: {
                userId,
                NOT: { token: currentSessionToken },
            },
        });
        return { success: true };
    }
    async updateNotifications(userId, dto) {
        if (dto.emailMarketing === undefined &&
            dto.emailProductUpdates === undefined &&
            dto.emailSecurityAlerts === undefined) {
            throw new common_1.BadRequestException('At least one notification preference must be provided');
        }
        const data = {};
        if (dto.emailMarketing !== undefined)
            data.emailMarketing = dto.emailMarketing;
        if (dto.emailProductUpdates !== undefined)
            data.emailProductUpdates = dto.emailProductUpdates;
        if (dto.emailSecurityAlerts !== undefined)
            data.emailSecurityAlerts = dto.emailSecurityAlerts;
        return this.prisma.userPreferences.upsert({
            where: { userId },
            create: { userId, ...data },
            update: data,
            select: {
                emailMarketing: true,
                emailProductUpdates: true,
                emailSecurityAlerts: true,
            },
        });
    }
    async deleteAccount(userId, dto) {
        const account = await this.prisma.account.findFirst({
            where: { userId, providerId: 'credential' },
            select: { password: true },
        });
        if (!account?.password) {
            throw new common_1.UnauthorizedException('No credential account found');
        }
        const passwordValid = await bcrypt.compare(dto.currentPassword, account.password);
        if (!passwordValid) {
            throw new common_1.UnauthorizedException('Password is incorrect');
        }
        await this.prisma.user.delete({ where: { id: userId } });
        return { success: true };
    }
};
exports.SettingsService = SettingsService;
exports.SettingsService = SettingsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], SettingsService);
//# sourceMappingURL=settings.service.js.map