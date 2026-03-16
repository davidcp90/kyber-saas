import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { auth } from '../auth/auth';
import { OrganizationsService } from './organizations.service';
import { ActiveOrgGuard } from './guards/active-org.guard';
import { OrgAdminGuard } from './guards/org-admin.guard';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { SwitchOrganizationDto } from './dto/switch-organization.dto';
import { CreateInviteDto } from './dto/create-invite.dto';
import { ChangeRoleDto } from './dto/change-role.dto';

@Controller('api/v1/organizations')
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  private async resolveSession(req: any) {
    const session = await auth.api.getSession({ headers: req.headers as any });
    if (!session) throw new UnauthorizedException();
    return session;
  }

  // POST / — create organization
  @Post()
  async createOrganization(@Req() req: any, @Body() dto: CreateOrganizationDto) {
    const session = await this.resolveSession(req);
    return this.organizationsService.createOrganization(session.user.id, dto);
  }

  // GET /me — get active org
  @Get('me')
  @UseGuards(ActiveOrgGuard)
  async getActiveOrg(@Req() req: any) {
    return this.organizationsService.getActiveOrg(req.activeOrg.id, req.membership);
  }

  // PATCH /me — update org (admin only)
  @Patch('me')
  @UseGuards(OrgAdminGuard)
  async updateOrg(@Req() req: any, @Body() dto: UpdateOrganizationDto) {
    return this.organizationsService.updateOrg(req.activeOrg.id, dto);
  }

  // DELETE /me — delete org (admin only)
  @Delete('me')
  @UseGuards(OrgAdminGuard)
  async deleteOrg(@Req() req: any) {
    return this.organizationsService.deleteOrg(req.activeOrg.id);
  }

  // POST /switch — switch active org
  @Post('switch')
  async switchOrg(@Req() req: any, @Body() dto: SwitchOrganizationDto) {
    const session = await this.resolveSession(req);
    return this.organizationsService.switchOrg(session.user.id, dto.organizationId);
  }

  // GET /mine — list all my orgs
  @Get('mine')
  async listMyOrgs(@Req() req: any) {
    const session = await this.resolveSession(req);
    return this.organizationsService.listMyOrgsForUser(session.user.id);
  }

  // GET /me/members — list members
  @Get('me/members')
  @UseGuards(ActiveOrgGuard)
  async listMembers(@Req() req: any) {
    return this.organizationsService.listMembers(req.activeOrg.id);
  }

  // PATCH /me/members/:userId — change role
  @Patch('me/members/:userId')
  @UseGuards(OrgAdminGuard)
  async changeMemberRole(
    @Req() req: any,
    @Param('userId') targetUserId: string,
    @Body() dto: ChangeRoleDto,
  ) {
    return this.organizationsService.changeMemberRole(
      req.activeOrg.id,
      targetUserId,
      dto.role,
      req.session.user.id,
    );
  }

  // DELETE /me/members/:userId — remove member
  @Delete('me/members/:userId')
  @UseGuards(ActiveOrgGuard)
  async removeMember(@Req() req: any, @Param('userId') targetUserId: string) {
    return this.organizationsService.removeMember(
      req.activeOrg.id,
      targetUserId,
      req.session.user.id,
      req.membership.role,
    );
  }

  // GET /me/invites — list pending invites (admin only)
  @Get('me/invites')
  @UseGuards(OrgAdminGuard)
  async listInvites(@Req() req: any) {
    return this.organizationsService.listInvites(req.activeOrg.id);
  }

  // POST /me/invites — create invite (admin only)
  @Post('me/invites')
  @UseGuards(OrgAdminGuard)
  async createInvite(@Req() req: any, @Body() dto: CreateInviteDto) {
    return this.organizationsService.createInvite(req.activeOrg.id, dto);
  }

  // DELETE /me/invites/:inviteId — revoke invite (admin only)
  @Delete('me/invites/:inviteId')
  @UseGuards(OrgAdminGuard)
  async revokeInvite(@Req() req: any, @Param('inviteId') inviteId: string) {
    return this.organizationsService.revokeInvite(req.activeOrg.id, inviteId);
  }
}
