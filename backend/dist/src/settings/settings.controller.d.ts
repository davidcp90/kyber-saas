import { SettingsService } from './settings.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateEmailDto } from './dto/update-email.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { UpdateNotificationsDto } from './dto/update-notifications.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
export declare class SettingsController {
    private readonly settingsService;
    constructor(settingsService: SettingsService);
    private resolveSession;
    getMe(req: any): Promise<{
        user: {
            name: string;
            image: string | null;
            id: string;
            email: string;
            createdAt: Date;
        };
        preferences: {
            emailMarketing: boolean;
            emailProductUpdates: boolean;
            emailSecurityAlerts: boolean;
        };
    }>;
    updateProfile(req: any, dto: UpdateProfileDto): Promise<{
        name: string;
        image: string | null;
        id: string;
    }>;
    updateEmail(req: any, dto: UpdateEmailDto): Promise<{
        email: string;
    }>;
    updatePassword(req: any, dto: UpdatePasswordDto): Promise<{
        success: boolean;
    }>;
    updateNotifications(req: any, dto: UpdateNotificationsDto): Promise<{
        emailMarketing: boolean;
        emailProductUpdates: boolean;
        emailSecurityAlerts: boolean;
    }>;
    deleteAccount(req: any, dto: DeleteAccountDto): Promise<{
        success: boolean;
    }>;
}
