import {
    Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import type {
    AssignDeviceView,
    CreateAssignDeviceMsg,
    DeleteAssignDeviceMsg,
    FindAssignDeviceMsg,
    JwtPayload,
    Paginated,
    UpdateAssignDeviceMsg,
} from '@app/shared';
import {
    ASSIGN_DEVICE_CMD,
    CreateAssignDeviceDto,
    FindAssignDeviceQueryDto,
    Role,
    UpdateAssignDeviceDto,
} from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('devices/assign')
export class AssignDevicesController {
    constructor(private readonly bus: BusService) {}

    @Get()
    findAll(
        @Query() query: FindAssignDeviceQueryDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<Paginated<AssignDeviceView>, FindAssignDeviceMsg>(
            ASSIGN_DEVICE_CMD.FIND_ALL,
            { q: query, actor },
        );
    }

    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.bus.send<AssignDeviceView, number>(
            ASSIGN_DEVICE_CMD.FIND_BY_ID,
            id,
        );
    }

    @Roles(Role.EMPLOYEE)
    @Post()
    create(
        @Body() dto: CreateAssignDeviceDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<AssignDeviceView, CreateAssignDeviceMsg>(
            ASSIGN_DEVICE_CMD.CREATE,
            { dto, actor },
        );
    }

    @Roles(Role.EMPLOYEE)
    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateAssignDeviceDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<AssignDeviceView, UpdateAssignDeviceMsg>(
            ASSIGN_DEVICE_CMD.UPDATE,
            { id, data: dto, actor },
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER)
    @Patch(':id/confirm')
    confirm(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateAssignDeviceDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<AssignDeviceView, UpdateAssignDeviceMsg>(
            ASSIGN_DEVICE_CMD.CONFIRM,
            { id, data: dto, actor },
        );
    }

    @Roles(Role.EMPLOYEE)
    @Delete(':id')
    delete(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<AssignDeviceView, DeleteAssignDeviceMsg>(
            ASSIGN_DEVICE_CMD.DELETE,
            { id, actor },
        );
    }
}
