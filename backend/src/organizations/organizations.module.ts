import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';
import { ActiveOrgGuard } from './guards/active-org.guard';
import { OrgAdminGuard } from './guards/org-admin.guard';

@Module({
  imports: [PrismaModule],
  controllers: [OrganizationsController],
  providers: [OrganizationsService, ActiveOrgGuard, OrgAdminGuard],
  exports: [OrganizationsService],
})
export class OrganizationsModule {}
