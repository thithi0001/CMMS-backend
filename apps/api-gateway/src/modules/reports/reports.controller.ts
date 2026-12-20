import { Controller, Get, Query } from "@nestjs/common";
import type { 
    TicketStats, ReportTicketMsg, 
    TaskStats, ReportTaskMsg, 
    DeviceStats, ReportDeviceMsg, 
    UserStats, 
    JwtPayload,
} from "@app/shared";
import { 
    REPORT_CMD, Role, 
    ReportDeviceDto, 
    ReportTaskDto, 
    ReportTicketDto, 
} from "@app/shared";
import { BusService } from "../../bus/bus.service";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";

@Controller('reports')
export class ReportsController {
    constructor(private readonly bus: BusService) {}

    @Roles(Role.ADMIN)
    @Get('users/stats')
    userStats() {
        return this.bus.send<UserStats, Record<string, never>>(
            REPORT_CMD.USER_STATS, {}
        );
    }

    @Get('devices/stats')
    deviceStats(
        @Query() q: ReportDeviceDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<DeviceStats, ReportDeviceMsg>(
            REPORT_CMD.DEVICE_STATS, {
                q, actor
            }
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER, Role.TECHNICIAN)
    @Get('tasks/stats')
    taskStats(
        @Query() q: ReportTaskDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<TaskStats, ReportTaskMsg>(
            REPORT_CMD.TASK_STATS, {
                q, actor
            }
        );
    }

    @Get('tickets/stats')
    ticketStats(
        @Query() q: ReportTicketDto,
    ) {
        return this.bus.send<TicketStats, ReportTicketMsg>(
            REPORT_CMD.TICKET_STATS, { q }
        );
    }


}