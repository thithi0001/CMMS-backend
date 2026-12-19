import { Type } from 'class-transformer';
import {
    IsBoolean, IsDateString,
    IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString,
    Matches, Max, MaxLength, Min, MinLength
} from 'class-validator';
import { DateRangeQueryDto, FindQueryDto } from '@app/shared/types/dto';
import { TimeFrame } from './report.enums';
import { Role } from '@app/shared/types';

export class ReportQueryDto extends FindQueryDto {
    // from, to, me
    
    @IsOptional()
    @IsIn(Object.values(TimeFrame))
    timeFrame?: TimeFrame;
    
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    timeValue?: number;
    
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(2020)
    years?: number;
}

export class ReportDeviceDto extends ReportQueryDto {
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(10)
    topBrokenDevice?: number;
}

export class ReportTaskDto extends ReportQueryDto {}
export class ReportTicketDto extends ReportQueryDto {}