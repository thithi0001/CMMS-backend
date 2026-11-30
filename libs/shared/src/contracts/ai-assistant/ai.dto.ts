import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { RequestUploadDto } from '../storage/storage.dto';

export class RequestDocumentUploadDto extends RequestUploadDto {
  @IsOptional() @IsString() @MaxLength(200) title?: string;
  @IsOptional() @IsString() @MaxLength(100) deviceType?: string;
  @IsOptional() @IsString() @MaxLength(100) manufacturer?: string;
  @IsOptional() @IsString() @MaxLength(100) deviceModel?: string;
}

export class ListDocumentsQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
  @IsOptional()
  @IsIn(['UPLOADING', 'PROCESSING', 'READY', 'FAILED'])
  status?: 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED';
  @IsOptional() @IsString() deviceType?: string;
}

export class ListConversationsQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

export class AskDto {
  @IsString() @IsNotEmpty() @MaxLength(2000) question!: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) conversationId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) deviceId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) ticketId?: number;
}

export class DiagnoseDto {
  @Type(() => Number) @IsInt() @Min(1) ticketId!: number;
  @IsOptional() @IsString() @MaxLength(2000) note?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) conversationId?: number;
}
