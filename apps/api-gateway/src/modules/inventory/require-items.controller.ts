import {
    Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import type {
    CreateRequireItemMsg, ConfirmRequireItemMsg, DeleteRequireItemMsg, JwtPayload, Paginated,
    RequireItemActionMsg, RequireItemView, UpdateRequireItemMsg,
} from '@app/shared';
import {
    CreateRequireItemDto, ConfirmRequireItemDto, FindRequireItemQueryDto, REQUIRE_ITEM_CMD, Role,
    UpdateRequireItemDto,
} from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('inventory/require')
export class RequireItemsController {
    constructor(private readonly bus: BusService) {}

    @Get()
    findAll(@Query() query: FindRequireItemQueryDto) {
        return this.bus.send<Paginated<RequireItemView>, FindRequireItemQueryDto>(
            REQUIRE_ITEM_CMD.FIND_ALL,
            query,
        );
    }

    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.bus.send<RequireItemView, number>(
            REQUIRE_ITEM_CMD.FIND_BY_ID,
            id,
        );
    }

    @Roles(Role.TECHNICIAN)
    @Post()
    create(
        @Body() dto: CreateRequireItemDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<RequireItemView, CreateRequireItemMsg>(
            REQUIRE_ITEM_CMD.CREATE,
            { dto, actor },
        );
    }

    @Roles(Role.TECHNICIAN)
    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() data: UpdateRequireItemDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<RequireItemView, UpdateRequireItemMsg>(
            REQUIRE_ITEM_CMD.UPDATE,
            { id, data, actor },
        );
    }

    @Roles(Role.TECHNICIAN)
    @Delete(':id')
    delete(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<RequireItemView, DeleteRequireItemMsg>(
            REQUIRE_ITEM_CMD.DELETE,
            { id, actor },
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER)
    @Post(':id/confirm')
    confirm(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: ConfirmRequireItemDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<RequireItemView, ConfirmRequireItemMsg>(
            REQUIRE_ITEM_CMD.CONFIRM,
            { id, data: dto, actor },
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER)
    @Post(':id/fulfill')
    fulfill(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<RequireItemView, RequireItemActionMsg>(
            REQUIRE_ITEM_CMD.FULFILL,
            { id, actor },
        );
    }
}
