import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { ActiveOrgGuard } from './active-org.guard';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class OrgAdminGuard extends ActiveOrgGuard implements CanActivate {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);
    const req = context.switchToHttp().getRequest();
    if (req.membership.role !== 'ADMIN') {
      throw new ForbiddenException({ error: 'INSUFFICIENT_ROLE' });
    }
    return true;
  }
}
