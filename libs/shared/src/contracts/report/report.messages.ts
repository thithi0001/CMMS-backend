import { DateRangeQueryDto, JwtPayload } from "@app/shared/types";
import { ReportDeviceDto } from "./report.dto";

export interface ReportDeviceMsg { q: ReportDeviceDto, actor: JwtPayload }
export interface DeviceStatMsg { q: DateRangeQueryDto, employeeId?: number }