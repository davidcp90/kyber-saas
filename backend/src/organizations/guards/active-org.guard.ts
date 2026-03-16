import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { auth } from '../../auth/auth';

@Injectable()
export class ActiveOrgGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const session = await auth.api.getSession({ headers: req.headers as any });
    if (!session) throw new ForbiddenException({ error: 'NOT_AUTHENTICATED' });

    const user = await this.prisma.user.findUnique({
      where: { id: session.user.id },
      select: { activeOrganizationId: true },
    });
    if (!user?.activeOrganizationId) {
      throw new ForbiddenException({ error: 'NO_ACTIVE_ORG' });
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
    if (!membership) throw new ForbiddenException({ error: 'NO_ACTIVE_ORG' });

    req.session = session;
    req.activeOrg = membership.organization;
    req.membership = membership;
    return true;
  }
}
