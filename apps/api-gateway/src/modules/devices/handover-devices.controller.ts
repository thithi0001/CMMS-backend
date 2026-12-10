import {
    Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import type {
    ConfirmHandoverDeviceMsg,
    CreateHandoverDeviceMsg,
    DeleteHandoverDeviceMsg,
    FindHandoverDeviceMsg,
    HandoverDeviceView,
    JwtPayload,
    Paginated,
    UpdateHandoverDeviceMsg,
} from '@app/shared';
import {
    CreateHandoverDeviceDto,
    ConfirmHandoverDeviceDto,
    FindHandoverDeviceQueryDto,
    HANDOVER_DEVICE_CMD,
    Role,
    UpdateHandoverDeviceDto,
} from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('devices/handover')
export class HandoverDevicesController {
    constructor(private readonly bus: BusService) {}

    @Get()
    findAll(
        @Query() query: FindHandoverDeviceQueryDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<Paginated<HandoverDeviceView>, FindHandoverDeviceMsg>(
            HANDOVER_DEVICE_CMD.FIND_ALL,
            { q: query, actor },
        );
    }

    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.bus.send<HandoverDeviceView, number>(
            HANDOVER_DEVICE_CMD.FIND_BY_ID,
            id,
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER, Role.TECHNICIAN)
    @Post()
    create(
        @Body() dto: CreateHandoverDeviceDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<HandoverDeviceView, CreateHandoverDeviceMsg>(
            HANDOVER_DEVICE_CMD.CREATE,
            { dto, actor },
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER, Role.TECHNICIAN)
    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateHandoverDeviceDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<HandoverDeviceView, UpdateHandoverDeviceMsg>(
            HANDOVER_DEVICE_CMD.UPDATE,
            { id, data: dto, actor },
        );
    }

    @Patch(':id/confirm')
    confirm(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: ConfirmHandoverDeviceDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<HandoverDeviceView, ConfirmHandoverDeviceMsg>(
            HANDOVER_DEVICE_CMD.CONFIRM,
            { id, data: dto, actor },
        );
    }

    @Delete(':id')
    delete(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<HandoverDeviceView, DeleteHandoverDeviceMsg>(
            HANDOVER_DEVICE_CMD.DELETE,
            { id, actor },
        );
    }
}
