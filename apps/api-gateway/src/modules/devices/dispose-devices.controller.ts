import {
    Body, Controller, Get, Param, ParseIntPipe, Post, Query,
} from '@nestjs/common';
import type {
    CreateDisposeDeviceMsg,
    DisposeDeviceView,
    FindDisposeDeviceMsg,
    JwtPayload,
    Paginated,
} from '@app/shared';
import {
    CreateDisposeDeviceDto,
    DISPOSE_DEVICE_CMD,
    FindDisposeDeviceQueryDto,
    Role,
} from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('devices/dispose')
export class DisposeDevicesController {
    constructor(private readonly bus: BusService) {}

    @Roles(Role.ADMIN, Role.MANAGER)
    @Get()
    findAll(
        @Query() query: FindDisposeDeviceQueryDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<Paginated<DisposeDeviceView>, FindDisposeDeviceMsg>(
            DISPOSE_DEVICE_CMD.FIND_ALL,
            { q: query, actor },
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER)
    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.bus.send<DisposeDeviceView, number>(
            DISPOSE_DEVICE_CMD.FIND_BY_ID,
            id,
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER)
    @Post()
    create(
        @Body() dto: CreateDisposeDeviceDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<DisposeDeviceView, CreateDisposeDeviceMsg>(
            DISPOSE_DEVICE_CMD.DISPOSE,
            { dto, actor },
        );
    }
}
