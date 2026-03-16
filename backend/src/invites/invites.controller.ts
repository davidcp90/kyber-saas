import {
  Controller,
  Get,
  Param,
  Post,
  Req,
  UnauthorizedException,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { auth } from '../auth/auth';
import { InvitesService } from './invites.service';

@Controller('api/v1/invites')
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class InvitesController {
  constructor(private readonly invitesService: InvitesService) {}

  // GET /:token — public, no auth required
  @Get(':token')
  async getInvite(@Param('token') token: string) {
    return this.invitesService.getInviteByToken(token);
  }

  // POST /:token/accept — requires session
  @Post(':token/accept')
  async acceptInvite(@Param('token') token: string, @Req() req: any) {
    const session = await auth.api.getSession({ headers: req.headers as any });
    if (!session) throw new UnauthorizedException();
    return this.invitesService.acceptInvite(
      token,
      session.user.id,
      session.user.email,
    );
  }
}
