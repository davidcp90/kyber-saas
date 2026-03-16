import { InvitesService } from './invites.service';
export declare class InvitesController {
    private readonly invitesService;
    constructor(invitesService: InvitesService);
    getInvite(token: string): Promise<{
        id: string;
        organizationId: string;
        organizationName: string;
        invitedEmail: string;
        expiresAt: Date;
        acceptedAt: Date | null;
        alreadyAccepted: boolean;
        expired: boolean;
    }>;
    acceptInvite(token: string, req: any): Promise<{
        success: boolean;
    }>;
}
