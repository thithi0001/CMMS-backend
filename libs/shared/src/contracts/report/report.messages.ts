import { DateRangeQueryDto, JwtPayload } from "@app/shared/types";
import { ReportDeviceDto, ReportTaskDto, ReportTicketDto } from "./report.dto";

export interface StatsQueryMsg { q: DateRangeQueryDto, employeeId?: number }

export interface DeviceStatsMsg extends StatsQueryMsg {}
export interface ReportDeviceMsg { q: ReportDeviceDto, actor: JwtPayload }

export interface TaskStatsMsg extends StatsQueryMsg {}
export interface ReportTaskMsg { q: ReportTaskDto, actor: JwtPayload }

export interface TicketStatsMsg extends StatsQueryMsg {}
export interface ReportTicketMsg { q: ReportTicketDto }

