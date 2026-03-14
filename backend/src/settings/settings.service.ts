import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateEmailDto } from './dto/update-email.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { UpdateNotificationsDto } from './dto/update-notifications.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async getMe(userId: string) {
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

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    if (dto.name === undefined && dto.image === undefined) {
      throw new BadRequestException('At least one field (name or image) must be provided');
    }

    const data: { name?: string; image?: string | null } = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.image !== undefined) data.image = dto.image;

    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, name: true, image: true },
    });
  }

  async updateEmail(userId: string, dto: UpdateEmailDto) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true },
    });

    if (user.email === dto.newEmail) {
      throw new BadRequestException('New email must be different from current email');
    }

    const account = await this.prisma.account.findFirst({
      where: { userId, providerId: 'credential' },
      select: { password: true },
    });

    if (!account?.password) {
      throw new UnauthorizedException('No credential account found');
    }

    const passwordValid = await bcrypt.compare(dto.currentPassword, account.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const existing = await this.prisma.user.findUnique({
      where: { email: dto.newEmail },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Email is already in use');
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { email: dto.newEmail },
      select: { email: true },
    });

    return { email: updated.email };
  }

  async updatePassword(
    userId: string,
    currentSessionToken: string,
    dto: UpdatePasswordDto,
  ) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const account = await this.prisma.account.findFirst({
      where: { userId, providerId: 'credential' },
      select: { id: true, password: true },
    });

    if (!account?.password) {
      throw new UnauthorizedException('No credential account found');
    }

    const passwordValid = await bcrypt.compare(dto.currentPassword, account.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Current password is incorrect');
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

  async updateNotifications(userId: string, dto: UpdateNotificationsDto) {
    if (
      dto.emailMarketing === undefined &&
      dto.emailProductUpdates === undefined &&
      dto.emailSecurityAlerts === undefined
    ) {
      throw new BadRequestException('At least one notification preference must be provided');
    }

    const data: {
      emailMarketing?: boolean;
      emailProductUpdates?: boolean;
      emailSecurityAlerts?: boolean;
    } = {};
    if (dto.emailMarketing !== undefined) data.emailMarketing = dto.emailMarketing;
    if (dto.emailProductUpdates !== undefined) data.emailProductUpdates = dto.emailProductUpdates;
    if (dto.emailSecurityAlerts !== undefined) data.emailSecurityAlerts = dto.emailSecurityAlerts;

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

  async deleteAccount(userId: string, dto: DeleteAccountDto) {
    const account = await this.prisma.account.findFirst({
      where: { userId, providerId: 'credential' },
      select: { password: true },
    });

    if (!account?.password) {
      throw new UnauthorizedException('No credential account found');
    }

    const passwordValid = await bcrypt.compare(dto.currentPassword, account.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Password is incorrect');
    }

    await this.prisma.user.delete({ where: { id: userId } });

    return { success: true };
  }
}
