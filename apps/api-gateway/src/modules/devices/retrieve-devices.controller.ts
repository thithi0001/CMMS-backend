import {
    Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import type {
    CreateRetrieveDeviceMsg,
    ConfirmRetrieveDeviceMsg,
    DeleteRetrieveDeviceMsg,
    FindRetrieveDeviceMsg,
    JwtPayload,
    Paginated,
    RetrieveDeviceView,
    UpdateRetrieveDeviceMsg,
} from '@app/shared';
import {
    CreateRetrieveDeviceDto,
    ConfirmRetrieveDeviceDto,
    FindRetrieveDeviceQueryDto,
    RETRIEVE_DEVICE_CMD,
    Role,
    UpdateRetrieveDeviceDto,
} from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('devices/retrieve')
export class RetrieveDevicesController {
    constructor(private readonly bus: BusService) {}

    @Get()
    findAll(
        @Query() query: FindRetrieveDeviceQueryDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<Paginated<RetrieveDeviceView>, FindRetrieveDeviceMsg>(
            RETRIEVE_DEVICE_CMD.FIND_ALL,
            { q: query, actor },
        );
    }

    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.bus.send<RetrieveDeviceView, number>(
            RETRIEVE_DEVICE_CMD.FIND_BY_ID,
            id,
        );
    }

    @Post()
    create(
        @Body() dto: CreateRetrieveDeviceDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<RetrieveDeviceView, CreateRetrieveDeviceMsg>(
            RETRIEVE_DEVICE_CMD.CREATE,
            { dto, actor },
        );
    }

    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateRetrieveDeviceDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<RetrieveDeviceView, UpdateRetrieveDeviceMsg>(
            RETRIEVE_DEVICE_CMD.UPDATE,
            { id, data: dto, actor },
        );
    }

    @Patch(':id/confirm')
    confirm(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: ConfirmRetrieveDeviceDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<RetrieveDeviceView, ConfirmRetrieveDeviceMsg>(
            RETRIEVE_DEVICE_CMD.CONFIRM,
            { id, data: dto, actor },
        );
    }

    @Delete(':id')
    delete(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<RetrieveDeviceView, DeleteRetrieveDeviceMsg>(
            RETRIEVE_DEVICE_CMD.DELETE,
            { id, actor },
        );
    }
}
