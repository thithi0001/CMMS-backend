import {
    Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import type {
    CreateInventorySourceMsg, DeleteInventorySourceMsg, InventorySourceView,
    JwtPayload, Paginated, UpdateInventorySourceMsg,
} from '@app/shared';
import {
    CreateInventorySourceDto, FindInventorySourceQueryDto,
    INVENTORY_SOURCE_CMD, Role, UpdateInventorySourceDto,
} from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('inventory/sources')
export class InventorySourcesController {
    constructor(private readonly bus: BusService) {}

    @Get()
    findAll(@Query() query: FindInventorySourceQueryDto) {
        return this.bus.send<Paginated<InventorySourceView>, FindInventorySourceQueryDto>(
            INVENTORY_SOURCE_CMD.FIND_ALL,
            query,
        );
    }

    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.bus.send<InventorySourceView, number>(
            INVENTORY_SOURCE_CMD.FIND_BY_ID,
            id,
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER)
    @Post()
    create(
        @Body() dto: CreateInventorySourceDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<InventorySourceView, CreateInventorySourceMsg>(
            INVENTORY_SOURCE_CMD.CREATE,
            { dto, actor },
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER)
    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() data: UpdateInventorySourceDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<InventorySourceView, UpdateInventorySourceMsg>(
            INVENTORY_SOURCE_CMD.UPDATE,
            { id, data, actor },
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER)
    @Delete(':id')
    delete(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<InventorySourceView, DeleteInventorySourceMsg>(
            INVENTORY_SOURCE_CMD.DELETE,
            { id, actor },
        );
    }
}
