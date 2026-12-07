import { Transform, Type } from 'class-transformer';
import {
    ArrayNotEmpty,
    ArrayUnique,
    IsArray, IsBoolean, IsDateString,
    IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString,
    Matches, Max, MaxLength, Min, MinLength, ValidateNested
} from 'class-validator';
import { Role } from '@app/shared/types/role';
import { FindQueryDto } from '@app/shared/types/find-query';
import { InventorySourceType } from './inventory.enums';

// extend source
export class CreateInventorySourceDto {
    @IsNotEmpty() @IsString() name!: string;
    @IsNotEmpty() @IsString() code!: string;
    @IsNotEmpty() @IsIn(Object.values(InventorySourceType)) type!: InventorySourceType;
}

export class UpdateInventorySourceDto {
    @IsOptional() @IsString() name?: string;
    @IsOptional() @IsString() code?: string;
    @IsOptional() @IsIn(Object.values(InventorySourceType)) type?: InventorySourceType;
}

export class FindInventorySourceQueryDto extends FindQueryDto {
    @IsOptional() @IsIn(Object.values(InventorySourceType)) type?: InventorySourceType;
}

export class CreateItemDto {
    @Type(() => Number) @IsInt() @Min(1) manufacturerId!: number;
    @Type(() => Number) @IsInt() @Min(1) supplierId!: number;
    @IsNotEmpty() @IsString() name!: string;
    @IsNotEmpty() @IsString() code!: string;
    @IsNotEmpty() @IsString() unit!: string;
    @IsString() description?: string;
    @Type(() => Number) @IsInt() @Min(1) minimum!: number;
}

export class UpdateItemDto {
    @IsOptional() @IsString() name?: string;
    @IsOptional() @IsString() code?: string;
    @IsOptional() @IsString() unit?: string;
    @IsOptional() @IsString() description?: string;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) minimum?: number;
}

export class FindItemQueryDto extends FindQueryDto {
    @IsOptional() @IsString() unit?: string;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) manufacturerId?: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) supplierId?: number;
    @IsOptional() @Transform(({ value }) => value === 'true' ? true : value === 'false' ? false : value) @IsBoolean() isLow?: boolean;
}

export class CreateBatchDto {
    @Type(() => Number) @IsInt() @Min(1) itemId!: number;
    @Type(() => Number) @IsInt() @Min(1) quantity!: number;
    
    @IsOptional()
    @IsString()
    @Matches(/^\d{1,16}(?:\.\d{1,2})?$/, {
        message: 'unitPrice phải không âm, tối đa 16 chữ số nguyên và 2 chữ số thập phân'
    })
    unitPrice!: string;
    
    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/, {
        message: 'importDate phải có định dạng YYYY-MM-DD',
    })
    @IsDateString(
        { strict: true },
        { message: 'importDate không phải ngày hợp lệ' },
    )
    importDate!: string;
}

export class FindBatchQueryDto extends FindQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) itemId?: number;
}

export class CreateRequireItemDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) itemId?: number;
    @IsOptional() @IsString() reason?: string;
    @IsOptional() @IsString() requires?: string;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) quantity?: number;
}

export class UpdateRequireItemDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) itemId?: number | null;
    @IsOptional() @IsString() reason?: string;
    @IsOptional() @IsString() requires?: string;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) quantity?: number;
}

export class FindRequireItemQueryDto extends FindQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) itemId?: number;
    @IsOptional() @Transform(({ value }) => value === 'true' ? true : value === 'false' ? false : value) @IsBoolean() isConfirmed?: boolean;
    @IsOptional() @Transform(({ value }) => value === 'true' ? true : value === 'false' ? false : value) @IsBoolean() isFulfilled?: boolean;
}

export class UsageItemRequestDto {
    @Type(() => Number) @IsInt() @Min(1) itemId!: number;
    @Type(() => Number) @IsInt() @Min(1) requestedQuantity!: number;
}

export class CreateUsageItemListDto {
    @Type(() => Number) @IsInt() @Min(1) taskId!: number;
    
    @IsArray()
    @ArrayNotEmpty()
    @ArrayUnique((item: UsageItemRequestDto) => item.itemId)
    @ValidateNested({ each: true })
    @Type(() => UsageItemRequestDto)
    requestedItems!: UsageItemRequestDto[];
}

export class UpdateUsageItemListRequestDto {
    @Type(() => Number) @IsInt() @Min(1) itemId!: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) quantityToAdd?: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(0) used?: number;
}

export class UpdateUsageItemListDto {
    @IsArray()
    @ArrayNotEmpty()
    @ArrayUnique((item: UpdateUsageItemListRequestDto) => item.itemId)
    @ValidateNested({ each: true })
    @Type(() => UpdateUsageItemListRequestDto)
    items!: UpdateUsageItemListRequestDto[];
}

export class FindUsageItemListQueryDto extends FindQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) taskId?: number;
}

