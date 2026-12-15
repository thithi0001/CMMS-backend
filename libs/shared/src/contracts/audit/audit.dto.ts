import { Type } from 'class-transformer';
import {
    IsBoolean, IsDateString,
    IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString,
    Matches, Max, MaxLength, Min, MinLength
} from 'class-validator';
import { Role } from '@app/shared/types/role';
import { FindQueryDto } from '@app/shared/types/dto';
import { AuditSeverity } from './audit.enums';

export class FindAuditQueryDto extends FindQueryDto {
    // user-service && department && 
    @IsOptional() @IsString() source?: string; // service 
    @IsOptional() @IsString() module?: string; // module & table / entity type
    @IsOptional() @IsString() action?: string; 
    @IsOptional() @IsString() label?: string;
    @IsOptional() @IsString() actor?: string;

    @IsOptional() @IsIn(Object.values(AuditSeverity)) severity?: AuditSeverity;
    @IsOptional() @IsIn(Object.values(Role)) role?: Role;
}