import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateNotificationsDto {
  @IsOptional()
  @IsBoolean()
  emailMarketing?: boolean;

  @IsOptional()
  @IsBoolean()
  emailProductUpdates?: boolean;

  @IsOptional()
  @IsBoolean()
  emailSecurityAlerts?: boolean;
}
