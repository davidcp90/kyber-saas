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
            id: string;
            email: string;
            name: string;
            image: string | null;
            createdAt: Date;
        };
        preferences: {
            emailMarketing: boolean;
            emailProductUpdates: boolean;
            emailSecurityAlerts: boolean;
        };
    }>;
    updateProfile(userId: string, dto: UpdateProfileDto): Promise<{
        id: string;
        name: string;
        image: string | null;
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
