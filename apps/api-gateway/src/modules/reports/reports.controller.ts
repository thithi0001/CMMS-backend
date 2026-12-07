import { Controller, Get, Query } from '@nestjs/common';
import { REPORT_CMD, Role } from '@app/shared';
import type { JwtPayload } from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('reports')
export class ReportsController {
  constructor(private readonly bus: BusService) {}

  @Roles(Role.ADMIN, Role.MANAGER)
  @Get('overview')
  overview(@CurrentUser() actor: JwtPayload) {
    return this.bus.send(REPORT_CMD.OVERVIEW, { q: {}, actor });
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Get('requests/by-status')
  byStatus(@CurrentUser() actor: JwtPayload) {
    return this.bus.send(REPORT_CMD.REQUESTS_BY_STATUS, { q: {}, actor });
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Get('requests/by-month')
  byMonth(
    @Query('year') year: string,
    @CurrentUser() actor: JwtPayload,
  ) {
    return this.bus.send(REPORT_CMD.REQUESTS_BY_MONTH, { q: { year }, actor });
  }

  @Roles(Role.ADMIN, Role.MANAGER)
@Get('requests/by-equipment-type')
byEquipmentType(@CurrentUser() actor: JwtPayload) {
  return this.bus.send(REPORT_CMD.REQUESTS_BY_EQUIPMENT_TYPE, { q: {}, actor });
}

@Roles(Role.ADMIN, Role.MANAGER)
@Get('top-faulty-equipment')
topFaulty(
  @Query('limit') limit: number,
  @CurrentUser() actor: JwtPayload,
) {
  return this.bus.send(REPORT_CMD.TOP_FAULTY_EQUIPMENT, { q: { limit }, actor });
}

@Roles(Role.ADMIN, Role.MANAGER)
@Get('jobs')
jobs(
  @Query('from') from: string,
  @Query('to') to: string,
  @CurrentUser() actor: JwtPayload,
) {
  return this.bus.send(REPORT_CMD.JOBS, { q: { from, to }, actor });
}

@Roles(Role.ADMIN, Role.MANAGER)
@Get('users')
users(@CurrentUser() actor: JwtPayload) {
  return this.bus.send(REPORT_CMD.USERS, { q: {}, actor });
}

@Roles(Role.ADMIN, Role.MANAGER)
@Get('devices')
devices(
  @Query('from') from: string,
  @Query('to') to: string,
  @CurrentUser() actor: JwtPayload,
) {
  return this.bus.send(REPORT_CMD.DEVICES, { q: { from, to }, actor });
}

@Roles(Role.ADMIN, Role.MANAGER)
@Get('inventory')
inventory(
  @Query('from') from: string,
  @Query('to') to: string,
  @CurrentUser() actor: JwtPayload,
) {
  return this.bus.send(REPORT_CMD.INVENTORY, { q: { from, to }, actor });
}
}


