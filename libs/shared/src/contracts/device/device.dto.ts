import { Transform, Type } from 'class-transformer';
import {
    IsBoolean, IsDateString,
    IsEmail, IsIn, IsInt, IsNotEmpty, IsObject, IsOptional, IsString,
    Matches, Max, MaxLength, Min, MinLength
} from 'class-validator';
import { ConfirmDto, FindQueryDto } from '@app/shared/types/dto';
import { 
    DeviceState, IntervalUnit, DeviceSourceType, RequestStatus, HandoverType, 
} from './device.enums';

export class CreateCategoryDto {
    @IsString() @IsNotEmpty() name!: string;
    @IsString() @IsNotEmpty() code!: string;
    @IsOptional() @IsString() description?: string;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) intervalValue?: number;
    @IsOptional() @IsIn(Object.values(IntervalUnit)) intervalUnit?: IntervalUnit;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) depreciationPeriodMinMonths?: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) depreciationPeriodMaxMonths?: number;
}

export class UpdateCategoryDto {
    @IsOptional() @IsString() name?: string;
    @IsOptional() @IsString() code?: string;
    @IsOptional() @IsString() description?: string;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) intervalValue?: number;
    @IsOptional() @IsIn(Object.values(IntervalUnit)) intervalUnit?: IntervalUnit;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) depreciationPeriodMinMonths?: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) depreciationPeriodMaxMonths?: number;
}

export class FindCategoryQueryDto extends FindQueryDto {
    @IsOptional() @Transform(({ value }) => value === 'true' ? true : value === 'false' ? false : value) @IsBoolean() isActive?: boolean;
}

export class CreateDeviceSourceDto {
    @IsNotEmpty() @IsString() name!: string;
    @IsNotEmpty() @IsString() code!: string;
    @IsIn(Object.values(DeviceSourceType)) type!: DeviceSourceType;
}

export class UpdateDeviceSourceDto {
    @IsOptional() @IsString() name?: string;
    @IsOptional() @IsString() code?: string;
    @IsOptional() @IsIn(Object.values(DeviceSourceType)) type?: DeviceSourceType;
}

export class FindDeviceSourceQueryDto extends FindQueryDto {
    @IsOptional() @IsIn(Object.values(DeviceSourceType)) type?: DeviceSourceType;
}

export class CreateDeviceDto {
    @IsNotEmpty() @Type(() => Number) @IsInt() @Min(1) categoryId!: number;
    @IsNotEmpty() @Type(() => Number) @IsInt() @Min(1) manufacturerId!: number;
    @IsNotEmpty() @Type(() => Number) @IsInt() @Min(1) supplierId!: number;
    @IsNotEmpty() @IsString() code!: string;
    @IsOptional() @IsString() model?: string;
    @IsOptional() @IsString() serialNumber?: string;
    @IsOptional() @IsObject() specifications?: Record<string, string>;
    @IsOptional() @IsString() installLocation?: string;
    @IsOptional() @Type(() => Number) @IsInt() @Min(0) allocationPeriodMonths?: number;
    

    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/, {
        message: 'manufactureDate phải có định dạng YYYY-MM-DD',
    })
    @IsDateString(
        { strict: true },
        { message: 'manufactureDate không phải ngày hợp lệ' },
    )
    manufactureDate?: string;

    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/, {
        message: 'purchaseDate phải có định dạng YYYY-MM-DD',
    })
    @IsDateString(
        { strict: true },
        { message: 'purchaseDate không phải ngày hợp lệ' },
    )
    purchaseDate?: string;

    @IsOptional()
    @IsString()
    @Matches(/^\d{1,16}(?:\.\d{1,2})?$/, {
        message: 'purchasePrice phải không âm, tối đa 16 chữ số nguyên và 2 chữ số thập phân'
    })
    purchasePrice?: string;

    @IsOptional()
    @IsString()
    @Matches(/^\d{1,16}(?:\.\d{1,2})?$/, {
        message: 'originalCost phải không âm, tối đa 16 chữ số nguyên và 2 chữ số thập phân'
    })
    originalCost?: string;
}

export class UpdateDeviceDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) categoryId?: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) manufacturerId?: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) supplierId?: number;
    @IsOptional() @IsString() code?: string;
    @IsOptional() @IsString() model?: string;
    @IsOptional() @IsString() serialNumber?: string;
    @IsOptional() @IsObject() specifications?: Record<string, string>;
    @IsOptional() @IsString() installLocation?: string;
    @IsOptional() @Type(() => Number) @IsInt() @Min(0) allocationPeriodMonths?: number;

    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/, {
        message: 'manufactureDate phải có định dạng YYYY-MM-DD',
    })
    @IsDateString(
        { strict: true },
        { message: 'manufactureDate không phải ngày hợp lệ' },
    )
    manufactureDate?: string;

    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/, {
        message: 'purchaseDate phải có định dạng YYYY-MM-DD',
    })
    @IsDateString(
        { strict: true },
        { message: 'purchaseDate không phải ngày hợp lệ' },
    )
    purchaseDate?: string;

    @IsOptional()
    @IsString()
    @Matches(/^\d{1,16}(?:\.\d{1,2})?$/, {
        message: 'purchasePrice phải không âm, tối đa 16 chữ số nguyên và 2 chữ số thập phân'
    })
    purchasePrice?: string;

    @IsOptional()
    @IsString()
    @Matches(/^\d{1,16}(?:\.\d{1,2})?$/, {
        message: 'originalCost phải không âm, tối đa 16 chữ số nguyên và 2 chữ số thập phân'
    })
    originalCost?: string;
}

export class ChangeDeviceStateDto {
    @IsIn(Object.values(DeviceState)) newState!: DeviceState;
}

export class FindDeviceQueryDto extends FindQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) categoryId?: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) manufacturerId?: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) supplierId?: number;
    @IsOptional() @IsIn(Object.values(DeviceState)) state?: DeviceState;
}

export class GetDeviceStateHistoryDto extends FindQueryDto {}

export class CreateAssignDeviceDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) categoryId?: number;
    @IsNotEmpty() @IsString() reason!: string;
    @IsNotEmpty() @IsString() require!: string;
}

export class UpdateAssignDeviceDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) categoryId?: number;
    @IsOptional() @IsString() reason?: string;
    @IsOptional() @IsString() require?: string;
}

export class ConfirmAssignDeviceDto extends ConfirmDto {
    @IsIn(Object.values(RequestStatus)) status!: RequestStatus;
}

export class FindAssignDeviceQueryDto extends FindQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) categoryId?: number
    @IsOptional() @IsIn(Object.values(RequestStatus)) status?: RequestStatus;
}

export class CreateRetrieveDeviceDto {
    @Type(() => Number) @IsInt() @Min(1) deviceId!: number;
    @IsDateString() requiredTime!: string;
}

export class UpdateRetrieveDeviceDto {
    @IsOptional() @IsDateString() requiredTime?: string;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) handoverId?: number;
}

export class ConfirmRetrieveDeviceDto extends ConfirmDto {}

export class FindRetrieveDeviceQueryDto extends FindQueryDto {
    @IsOptional() @Transform(({ value }) => value === 'true' ? true : value === 'false' ? false : value) @IsBoolean() isConfirmed?: boolean;
}

export class CreateHandoverDeviceDto {
    @Type(() => Number) @IsInt() @Min(1) deviceId!: number;
    @Type(() => Number) @IsInt() @Min(1) deliverId!: number;
    @Type(() => Number) @IsInt() @Min(1) receiverId!: number;
    @IsIn(Object.values(HandoverType)) type!: HandoverType;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) taskId?: number;
}

export class UpdateHandoverDeviceDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) deliverId?: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) receiverId?: number;
    @IsOptional() @IsIn(Object.values(HandoverType)) type?: HandoverType;
}

export class ConfirmHandoverDeviceDto extends ConfirmDto {
    @IsOptional() @IsDateString() handoveredAt?: string;
}

export class FindHandoverDeviceQueryDto extends FindQueryDto {
    @IsOptional() @Transform(({ value }) => value === 'true' ? true : value === 'false' ? false : value) @IsBoolean() isHandoverd?: boolean;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) taskId?: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) deviceId?: number;
    @IsOptional() @IsIn(Object.values(HandoverType)) type?: HandoverType;
}

export class CreateDisposeDeviceDto {
    @Type(() => Number) @IsInt() @Min(1) deviceId!: number;
    @IsOptional() @IsString() reason?: string;
    
    @Matches(/^\d{4}-\d{2}-\d{2}$/, {
        message: 'disposalDate phải có định dạng YYYY-MM-DD',
    })
    @IsDateString(
        { strict: true },
        { message: 'disposalDate không phải ngày hợp lệ' },
    )
    disposalDate!: string;
    
    @IsString()
    @Matches(/^\d{1,16}(?:\.\d{1,2})?$/, {
        message: 'disposalValue phải không âm, tối đa 16 chữ số nguyên và 2 chữ số thập phân'
    })
    disposalValue!: string;    
}

export class FindDisposeDeviceQueryDto extends FindQueryDto {}

export class CreateDeviceEmployeeDto {
    @Type(() => Number) @IsInt() @Min(1) deviceId!: number;
    @Type(() => Number) @IsInt() @Min(1) employeeId!: number;
    @IsOptional() @IsDateString() assignedAt?: string;
}

export class UpdateDeviceEmployeeDto {
    @IsDateString() returnedAt!: string;
    @IsOptional() @IsIn(Object.values(DeviceState)) newState?: DeviceState;
}

export class FindDeviceEmployeeQueryDto extends FindQueryDto {
    @IsOptional() @Transform(({ value }) => value === 'true' ? true : value === 'false' ? false : value) @IsBoolean() isReturned?: boolean;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) deviceId?: number;
}

