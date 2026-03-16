import { PrismaService } from '../prisma/prisma.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { CreateInviteDto } from './dto/create-invite.dto';
export declare class OrganizationsService {
    private prisma;
    constructor(prisma: PrismaService);
    private generateSlug;
    createOrganization(userId: string, dto: CreateOrganizationDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        slug: string;
    }>;
    getActiveOrg(orgId: string, membership: any): Promise<{
        role: any;
        memberCount: number;
        name?: string | undefined;
        id?: string | undefined;
        createdAt?: Date | undefined;
        updatedAt?: Date | undefined;
        slug?: string | undefined;
    }>;
    updateOrg(orgId: string, dto: UpdateOrganizationDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        slug: string;
    }>;
    deleteOrg(orgId: string): Promise<{
        success: boolean;
    }>;
    switchOrg(userId: string, organizationId: string): Promise<{
        success: boolean;
    }>;
    listMyOrgsForUser(userId: string): Promise<{
        id: string;
        name: string;
        slug: string;
        role: import("@prisma/client").$Enums.OrgRole;
        isActive: boolean;
    }[]>;
    listMyOrgs(userId: string, activeOrganizationId: string | null): Promise<{
        id: string;
        name: string;
        slug: string;
        role: import("@prisma/client").$Enums.OrgRole;
        isActive: boolean;
    }[]>;
    listMembers(orgId: string): Promise<{
        userId: string;
        name: string;
        email: string;
        role: import("@prisma/client").$Enums.OrgRole;
        joinedAt: Date;
    }[]>;
    changeMemberRole(orgId: string, targetUserId: string, role: 'ADMIN' | 'MEMBER', callerUserId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        role: import("@prisma/client").$Enums.OrgRole;
        organizationId: string;
    }>;
    removeMember(orgId: string, targetUserId: string, callerUserId: string, callerRole: string): Promise<{
        success: boolean;
    }>;
    listInvites(orgId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        token: string;
        expiresAt: Date;
        organizationId: string;
        invitedEmail: string;
        acceptedAt: Date | null;
    }[]>;
    createInvite(orgId: string, dto: CreateInviteDto): Promise<{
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
    revokeInvite(orgId: string, inviteId: string): Promise<{
        success: boolean;
    }>;
    getInviteByToken(token: string): Promise<{
        organization: {
            name: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        token: string;
        expiresAt: Date;
        organizationId: string;
        invitedEmail: string;
        acceptedAt: Date | null;
    }>;
    acceptInvite(token: string, userId: string, userEmail: string): Promise<{
        success: boolean;
    }>;
}
