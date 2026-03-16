import { IsEnum } from 'class-validator';

export class ChangeRoleDto {
  @IsEnum(['ADMIN', 'MEMBER'])
  role: 'ADMIN' | 'MEMBER';
}
