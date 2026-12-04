import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { NotificationTag } from './notification.enums';

export class ListNotificationsQueryDto {
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    cursor?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(50)
    limit = 20;

    @IsOptional()
    @Transform(({ value }) => {
        if (value === 'true') return true;
        if (value === 'false') return false;
        return value;
    })
    @IsBoolean()
    unreadOnly?: boolean;

    @IsOptional()
    @IsIn(Object.values(NotificationTag))
    tag?: NotificationTag;
}

export class MarkAllReadDto {
    @IsOptional()
    @IsIn(Object.values(NotificationTag))
    tag?: NotificationTag;
}