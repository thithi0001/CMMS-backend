import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { REPORT_CMD } from '@app/shared';
import type {
  ReportByMonthMsg,
  ReportByStatusMsg,
  ReportOverviewMsg,
  ReportByEquipmentTypeMsg,
  ReportTopFaultyMsg,
  ReportJobsMsg,
  ReportUsersMsg,
  ReportDevicesMsg,
  ReportInventoryMsg,
} from '@app/shared';
import { ReportServiceService } from './report-service.service';

@Controller()
export class ReportServiceController {
  constructor(private readonly reportService: ReportServiceService) {}

  @MessagePattern(REPORT_CMD.OVERVIEW)
  overview(@Payload() msg: ReportOverviewMsg) {
    return this.reportService.getOverview(msg);
  }

  @MessagePattern(REPORT_CMD.REQUESTS_BY_STATUS)
  byStatus(@Payload() msg: ReportByStatusMsg) {
    return this.reportService.getRequestsByStatus(msg);
  }

  @MessagePattern(REPORT_CMD.REQUESTS_BY_MONTH)
  byMonth(@Payload() msg: ReportByMonthMsg) {
    return this.reportService.getRequestsByMonth(msg);
  }

  @MessagePattern(REPORT_CMD.REQUESTS_BY_EQUIPMENT_TYPE)
byEquipmentType(@Payload() msg: ReportByEquipmentTypeMsg) {
  return this.reportService.getRequestsByEquipmentType(msg);
}

@MessagePattern(REPORT_CMD.TOP_FAULTY_EQUIPMENT)
topFaulty(@Payload() msg: ReportTopFaultyMsg) {
  return this.reportService.getTopFaultyEquipment(msg);
}

@MessagePattern(REPORT_CMD.JOBS)
jobs(@Payload() msg: ReportJobsMsg) {
  return this.reportService.getJobs(msg);
}

@MessagePattern(REPORT_CMD.USERS)
users(@Payload() msg: ReportUsersMsg) {
  return this.reportService.getUsers(msg);
}

@MessagePattern(REPORT_CMD.DEVICES)
devices(@Payload() msg: ReportDevicesMsg) {
  return this.reportService.getDevices(msg);
}

@MessagePattern(REPORT_CMD.INVENTORY)
inventory(@Payload() msg: ReportInventoryMsg) {
  return this.reportService.getInventory(msg);
}
}