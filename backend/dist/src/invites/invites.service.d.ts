import { PrismaService } from '../prisma/prisma.service';
export declare class InvitesService {
    private prisma;
    constructor(prisma: PrismaService);
    getInviteByToken(token: string): Promise<{
        id: string;
        organizationId: string;
        organizationName: string;
        invitedEmail: string;
        expiresAt: Date;
        acceptedAt: Date | null;
        alreadyAccepted: boolean;
        expired: boolean;
    }>;
    acceptInvite(token: string, userId: string, userEmail: string): Promise<{
        success: boolean;
    }>;
}
