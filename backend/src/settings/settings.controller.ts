import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Req,
  UnauthorizedException,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { auth } from '../auth/auth';
import { SettingsService } from './settings.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateEmailDto } from './dto/update-email.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { UpdateNotificationsDto } from './dto/update-notifications.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';

function getSessionToken(req: any): string {
  const cookie: string = req.headers?.cookie ?? '';
  const match = cookie.match(/better-auth\.session_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

@Controller('api/v1/settings')
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  private async resolveSession(req: any) {
    const session = await auth.api.getSession({ headers: req.headers as any });
    if (!session) throw new UnauthorizedException();
    return session;
  }

  @Get('me')
  async getMe(@Req() req: any) {
    const session = await this.resolveSession(req);
    return this.settingsService.getMe(session.user.id);
  }

  @Patch('profile')
  async updateProfile(@Req() req: any, @Body() dto: UpdateProfileDto) {
    const session = await this.resolveSession(req);
    return this.settingsService.updateProfile(session.user.id, dto);
  }

  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @Patch('email')
  async updateEmail(@Req() req: any, @Body() dto: UpdateEmailDto) {
    const session = await this.resolveSession(req);
    return this.settingsService.updateEmail(session.user.id, dto);
  }

  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @Patch('password')
  async updatePassword(@Req() req: any, @Body() dto: UpdatePasswordDto) {
    const session = await this.resolveSession(req);
    const currentSessionToken = getSessionToken(req);
    return this.settingsService.updatePassword(session.user.id, currentSessionToken, dto);
  }

  @Patch('notifications')
  async updateNotifications(@Req() req: any, @Body() dto: UpdateNotificationsDto) {
    const session = await this.resolveSession(req);
    return this.settingsService.updateNotifications(session.user.id, dto);
  }

  @Throttle({ default: { ttl: 60000, limit: 3 } })
  @Delete('account')
  async deleteAccount(@Req() req: any, @Body() dto: DeleteAccountDto) {
    const session = await this.resolveSession(req);
    return this.settingsService.deleteAccount(session.user.id, dto);
  }
}
