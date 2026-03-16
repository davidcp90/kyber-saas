import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateEmailDto } from './dto/update-email.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { UpdateNotificationsDto } from './dto/update-notifications.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
export declare class SettingsService {
    private prisma;
    constructor(prisma: PrismaService);
    getMe(userId: string): Promise<{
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
    updateProfile(userId: string, dto: UpdateProfileDto): Promise<{
        name: string;
        image: string | null;
        id: string;
    }>;
    updateEmail(userId: string, dto: UpdateEmailDto): Promise<{
        email: string;
    }>;
    updatePassword(userId: string, currentSessionToken: string, dto: UpdatePasswordDto): Promise<{
        success: boolean;
    }>;
    updateNotifications(userId: string, dto: UpdateNotificationsDto): Promise<{
        emailMarketing: boolean;
        emailProductUpdates: boolean;
        emailSecurityAlerts: boolean;
    }>;
    deleteAccount(userId: string, dto: DeleteAccountDto): Promise<{
        success: boolean;
    }>;
}
