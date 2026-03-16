import { IsString, IsNotEmpty } from 'class-validator';

export class SwitchOrganizationDto {
  @IsString()
  @IsNotEmpty()
  organizationId: string;
}
