import { CanActivate, ExecutionContext } from '@nestjs/common';
import { ActiveOrgGuard } from './active-org.guard';
import { PrismaService } from '../../prisma/prisma.service';
export declare class OrgAdminGuard extends ActiveOrgGuard implements CanActivate {
    constructor(prisma: PrismaService);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
