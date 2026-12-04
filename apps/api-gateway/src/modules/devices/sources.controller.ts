import {
  Body, Controller, Delete, Get, Param, 
  ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import type {
    DeviceSourceView,
    CreateDeviceSourceMsg,
    DeleteDeviceSourceMsg,
    UpdateDeviceSourceMsg,
    JwtPayload, Paginated,
} from '@app/shared';
import { 
    DEVICE_SOURCE_CMD,
    Role,
    FindDeviceSourceQueryDto,
    CreateDeviceSourceDto,
    UpdateDeviceSourceDto,
} from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('devices/sources')
export class DeviceSourcesController {
    constructor(
        private readonly bus: BusService
    ) {}

    @Get()
    findAll(
        @Query() query: FindDeviceSourceQueryDto
    ) {
        return this.bus.send<Paginated<DeviceSourceView>, FindDeviceSourceQueryDto>(
            DEVICE_SOURCE_CMD.FIND_ALL, query
        );
    }

    @Get(':id')
    findOne(
        @Param('id', ParseIntPipe) id: number
    ) {
        return this.bus.send<DeviceSourceView, number>(
            DEVICE_SOURCE_CMD.FIND_BY_ID, id
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER)
    @Post()
    create(
        @Body() dto: CreateDeviceSourceDto,
        @CurrentUser() actor: JwtPayload
    ) {
        return this.bus.send<DeviceSourceView, CreateDeviceSourceMsg>(
            DEVICE_SOURCE_CMD.CREATE, {
                dto, actor
            }
        );
    }
    
    @Roles(Role.ADMIN, Role.MANAGER)
    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateDeviceSourceDto,
        @CurrentUser() actor: JwtPayload
    ) {
        return this.bus.send<DeviceSourceView, UpdateDeviceSourceMsg>(
            DEVICE_SOURCE_CMD.UPDATE, {
                id, data: dto, actor
            }
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER)
    @Delete(':id')
    delete(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() actor: JwtPayload
    ) {
        return this.bus.send<DeviceSourceView, DeleteDeviceSourceMsg>(
            DEVICE_SOURCE_CMD.DELETE, {
                id, actor
            }
        );
    }
}