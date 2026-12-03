import { Type } from 'class-transformer';
import {
    IsBoolean, IsDateString,
    IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString,
    Matches, Max, MaxLength, Min, MinLength
} from 'class-validator';
import { FindQueryDto } from '@app/shared/types/find-query';
import { NotificationTag } from './notification.enums';

export class CreateNotificationDto {
    
}

export class FindNotificationQueryDto extends FindQueryDto {}