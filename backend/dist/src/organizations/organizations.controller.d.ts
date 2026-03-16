import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { SwitchOrganizationDto } from './dto/switch-organization.dto';
import { CreateInviteDto } from './dto/create-invite.dto';
import { ChangeRoleDto } from './dto/change-role.dto';
export declare class OrganizationsController {
    private readonly organizationsService;
    constructor(organizationsService: OrganizationsService);
    private resolveSession;
    createOrganization(req: any, dto: CreateOrganizationDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        slug: string;
    }>;
    getActiveOrg(req: any): Promise<{
        role: any;
        memberCount: number;
        name?: string | undefined;
        id?: string | undefined;
        createdAt?: Date | undefined;
        updatedAt?: Date | undefined;
        slug?: string | undefined;
    }>;
    updateOrg(req: any, dto: UpdateOrganizationDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        slug: string;
    }>;
    deleteOrg(req: any): Promise<{
        success: boolean;
    }>;
    switchOrg(req: any, dto: SwitchOrganizationDto): Promise<{
        success: boolean;
    }>;
    listMyOrgs(req: any): Promise<{
        id: string;
        name: string;
        slug: string;
        role: import("@prisma/client").$Enums.OrgRole;
        isActive: boolean;
    }[]>;
    listMembers(req: any): Promise<{
        userId: string;
        name: string;
        email: string;
        role: import("@prisma/client").$Enums.OrgRole;
        joinedAt: Date;
    }[]>;
    changeMemberRole(req: any, targetUserId: string, dto: ChangeRoleDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        role: import("@prisma/client").$Enums.OrgRole;
        organizationId: string;
    }>;
    removeMember(req: any, targetUserId: string): Promise<{
        success: boolean;
    }>;
    listInvites(req: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        token: string;
        expiresAt: Date;
        organizationId: string;
        invitedEmail: string;
        acceptedAt: Date | null;
    }[]>;
    createInvite(req: any, dto: CreateInviteDto): Promise<{
        invite: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            token: string;
            expiresAt: Date;
            organizationId: string;
            invitedEmail: string;
            acceptedAt: Date | null;
        };
        inviteUrl: string;
    }>;
    revokeInvite(req: any, inviteId: string): Promise<{
        success: boolean;
    }>;
}
