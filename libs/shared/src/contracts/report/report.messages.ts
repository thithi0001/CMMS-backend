import type { JwtPayload } from '@app/shared/types/jwt-payload';
import type { ReportQueryDto } from './report.dto';

export interface ReportMsg {
  q: ReportQueryDto;
  actor: JwtPayload;
}

export interface ReportOverviewMsg extends ReportMsg {}
export interface ReportByStatusMsg extends ReportMsg {}
export interface ReportByMonthMsg extends ReportMsg {}
export interface ReportByEquipmentTypeMsg extends ReportMsg {}
export interface ReportByTechnicianMsg extends ReportMsg {}
export interface ReportTopFaultyMsg extends ReportMsg {}
export interface ReportUpcomingMsg extends ReportMsg {}
export interface ReportOverdueMsg extends ReportMsg {}
export interface ReportJobsMsg extends ReportMsg {}
export interface ReportUsersMsg extends ReportMsg {}
export interface ReportDevicesMsg extends ReportMsg {}
export interface ReportInventoryMsg extends ReportMsg {}