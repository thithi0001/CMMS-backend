import {
    Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import type {
    CreateDeviceEmployeeMsg,
    DeviceEmployeeView,
    FindDeviceEmployeeMsg,
    JwtPayload,
    Paginated,
    UpdateDeviceEmployeeMsg,
} from '@app/shared';
import {
    CreateDeviceEmployeeDto,
    DEVICE_EMPLOYEE_CMD,
    FindDeviceEmployeeQueryDto,
    Role,
    UpdateDeviceEmployeeDto,
} from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('devices/employees')
export class DeviceEmployeesController {
    constructor(private readonly bus: BusService) {}

    @Get()
    findAll(
        @Query() query: FindDeviceEmployeeQueryDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<Paginated<DeviceEmployeeView>, FindDeviceEmployeeMsg>(
            DEVICE_EMPLOYEE_CMD.FIND_ALL,
            { q: query, actor },
        );
    }

    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.bus.send<DeviceEmployeeView, number>(
            DEVICE_EMPLOYEE_CMD.FIND_BY_ID,
            id,
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER)
    @Post()
    create(
        @Body() dto: CreateDeviceEmployeeDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<DeviceEmployeeView, CreateDeviceEmployeeMsg>(
            DEVICE_EMPLOYEE_CMD.CREATE,
            { dto, actor },
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER)
    @Patch(':id/return')
    returnDevice(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateDeviceEmployeeDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<DeviceEmployeeView, UpdateDeviceEmployeeMsg>(
            DEVICE_EMPLOYEE_CMD.RETURN,
            { id, data: dto, actor },
        );
    }
}
