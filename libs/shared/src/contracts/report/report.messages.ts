import { JwtPayload } from "@app/shared/types";
import { ReportDeviceDto } from "./report.dto";

export interface ReportDeviceMsg {q: ReportDeviceDto, actor: JwtPayload }