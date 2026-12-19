import { Controller } from "@nestjs/common";
import { MessagePattern, Payload } from "@nestjs/microservices";
import { ReportsService } from "./reports.service";
import { REPORT_CMD } from "@app/shared";
import type { ReportDeviceMsg, ReportTaskMsg } from "@app/shared";


@Controller()
export class ReportsController {
    constructor(private readonly reports: ReportsService) {}

    @MessagePattern(REPORT_CMD.USER_STATS)
    getUserStats() {
        return this.reports.getUserStats();
    }

    @MessagePattern(REPORT_CMD.DEVICE_STATS)
    getDeviceStats(@Payload() msg: ReportDeviceMsg) {
        return this.reports.getDeviceStats(msg);
    }

    @MessagePattern(REPORT_CMD.TASK_STATS)
    getTaskStats(@Payload() msg: ReportTaskMsg) {
        return this.reports.getTaskStats(msg);
    }
}
