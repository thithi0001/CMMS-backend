import { Transform, Type } from 'class-transformer';
import {
    IsBoolean, IsDateString,
    IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString,
    Matches, Max, MaxLength, Min, MinLength
} from 'class-validator';
import { ConfirmDto, FindQueryDto } from '@app/shared/types/dto';
import { TaskStage, TaskTag, Priority, AcceptanceStatus, ProposalStatus } from './maintenance.enums';
import { DeviceState } from '../device';

export class CreateTaskDto {
    @IsString() title!: string;
    @IsString() content!: string;
    @IsIn(Object.values(TaskTag)) tag!: TaskTag;
    @IsOptional() @IsDateString() scheduledStartAt?: string;
    @IsOptional() @IsDateString() scheduledEndAt?: string;
}

export class UpdateTaskDto {
    @IsOptional() @IsString() title?: string;
    @IsOptional() @IsIn(Object.values(TaskTag)) tag?: TaskTag;
    @IsOptional() @IsString() content?: string;
    @IsOptional() @IsDateString() scheduledStartAt?: string;
    @IsOptional() @IsDateString() scheduledEndAt?: string;
}

export class ChangeTaskStageDto {
    @IsIn(Object.values(TaskStage)) newStage!: TaskStage;
    @IsOptional() @IsIn(Object.values(DeviceState)) deviceNewState?: DeviceState;
}

export class AttachToTaskDto {
    @Type(() => Number) @IsInt() @Min(1) attachmentId!: number;
}

export class FindTaskQueryDto extends FindQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) deviceId?: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) ticketId?: number;
    @IsOptional() @IsIn(Object.values(TaskTag)) tag?: TaskTag;
    @IsOptional() @IsIn(Object.values(TaskStage)) stage?: TaskStage;
}

export class FindDeviceHistoryQueryDto {
    @Type(() => Number) @IsInt() @Min(1) deviceId!: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(5) @Max(10) limit?: number = 5;
}

export class CreateTicketDto {
    @Type(() => Number) @IsInt() @Min(1) deviceId!: number
    @IsIn(Object.values(Priority)) priority?: Priority;
    @IsOptional() @IsString() description?: string;
    @IsOptional() @IsString() imgUrl?: string;
}

export class UpdateTicketDto {
    @IsOptional() @IsIn(Object.values(Priority)) priority?: Priority;
    @IsOptional() @IsString() description?: string;
    @IsOptional() @IsString() imgUrl?: string;
}

export class ConfirmTicketDto extends ConfirmDto {}

export class FindTicketQueryDto extends FindQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) deviceId?: number;
    @IsOptional() @Transform(({ value }) => value === 'true' ? true : value === 'false' ? false : value) @IsBoolean() isConfirmed?: boolean;
    @IsOptional() @Transform(({ value }) => value === 'true' ? true : value === 'false' ? false : value) @IsBoolean() isResolved?: boolean;
    @IsOptional() @IsIn(Object.values(Priority)) priority?: Priority;
}

export class CreateAssigneeDto {
    @Type(() => Number) @IsInt() @Min(1) assigneeId!: number;
    @Type(() => Number) @IsInt() @Min(1) taskId!: number;
    @IsOptional() @IsDateString() deadline?: string;
}

export class FindAssigneeQueryDto extends FindQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) taskId?: number;
}

export class CreateTaskProposalDto {
    @Type(() => Number) @IsInt() @Min(1) taskId!: number;
    @IsOptional() @IsString() content?: string;
}

export class UpdateTaskProposalDto {
    @IsOptional() @IsString() content?: string;
}

export class ConfirmTaskProposalDto extends ConfirmDto {
    @IsIn(Object.values(ProposalStatus)) status!: ProposalStatus;
}

export class FindTaskProposalQueryDto extends FindQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) taskId?: number;
    @IsOptional() @IsIn(Object.values(ProposalStatus)) status?: ProposalStatus;
}

export class CreateDamageReportDto {
    @Type(() => Number) @IsInt() @Min(1) taskId!: number;
    @IsOptional() @IsString() content?: string;
}

export class UpdateDamageReportDto {
    @IsOptional() @IsString() content?: string;
}

export class ConfirmDamageReportDto extends ConfirmDto {
    @IsIn(Object.values(ProposalStatus)) status!: ProposalStatus;
}

export class FindDamageReportQueryDto extends FindQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) taskId?: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) deviceId?: number;
    @IsOptional() @IsIn(Object.values(ProposalStatus)) status?: ProposalStatus;
}

export class CreateDisposeProposalDto {
    @Type(() => Number) @IsInt() @Min(1) taskId!: number;
    @IsOptional() @IsString() content?: string;
}

export class UpdateDisposeProposalDto {
    @IsOptional() @IsString() content?: string;
}

export class ConfirmDisposeProposalDto extends ConfirmDto {
    @IsIn(Object.values(ProposalStatus)) status!: ProposalStatus;
}

export class FindDisposeProposalQueryDto extends FindQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) taskId?: number;
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) deviceId?: number;
    @IsOptional() @IsIn(Object.values(ProposalStatus)) status?: ProposalStatus;
}

export class CreateAcceptanceDto {
    @Type(() => Number) @IsInt() @Min(1) taskId!: number;
    @IsOptional() @IsString() content?: string;
}

export class UpdateAcceptanceDto {
    @IsOptional() @IsString() content?: string;
}

export class ConfirmAcceptanceDto extends ConfirmDto {
    @IsOptional() @IsString() review?: string;
    @IsIn(Object.values(AcceptanceStatus)) status!: AcceptanceStatus;
}

export class FindAcceptanceQueryDto extends FindQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) taskId?: number;
    @IsOptional() @IsIn(Object.values(AcceptanceStatus)) status?: AcceptanceStatus;
}