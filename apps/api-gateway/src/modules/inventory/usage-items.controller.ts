import {
    Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import type {
    BlockUsageItemListMsg, CreateUsageItemListMsg, JwtPayload, Paginated,
    UpdateUsageItemListMsg, UsageItemView, CreateUsageItemListResult,
    UpdateUsageItemListResult,
} from '@app/shared';
import {
    CreateUsageItemListDto, FindUsageItemListQueryDto, Role, UpdateUsageItemListDto,
    USAGE_ITEM_LIST_CMD,
} from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('inventory/usage')
export class UsageItemsController {
    constructor(private readonly bus: BusService) {}

    @Get()
    findAll(@Query() query: FindUsageItemListQueryDto) {
        return this.bus.send<Paginated<UsageItemView>, FindUsageItemListQueryDto>(
            USAGE_ITEM_LIST_CMD.FIND_ALL,
            query,
        );
    }

    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.bus.send<UsageItemView, number>(
            USAGE_ITEM_LIST_CMD.FIND_BY_ID,
            id,
        );
    }

    @Roles(Role.TECHNICIAN)
    @Post()
    create(
        @Body() dto: CreateUsageItemListDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<CreateUsageItemListResult, CreateUsageItemListMsg>(
            USAGE_ITEM_LIST_CMD.CREATE,
            { dto, actor },
        );
    }

    @Roles(Role.TECHNICIAN)
    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() data: UpdateUsageItemListDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<UpdateUsageItemListResult, UpdateUsageItemListMsg>(
            USAGE_ITEM_LIST_CMD.UPDATE,
            { id, data, actor },
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER, Role.TECHNICIAN)
    @Post(':id/block')
    block(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<UsageItemView, BlockUsageItemListMsg>(
            USAGE_ITEM_LIST_CMD.BLOCK,
            { id, actor },
        );
    }
}
