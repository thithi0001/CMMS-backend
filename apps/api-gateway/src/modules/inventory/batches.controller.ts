import {
    Body, Controller, Get, Param, ParseIntPipe, Post, Query,
} from '@nestjs/common';
import type {
    BatchView, CreateBatchMsg, FindBatchMsg, JwtPayload, Paginated,
} from '@app/shared';
import {
    BATCH_CMD, CreateBatchDto, FindBatchQueryDto, Role,
} from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('inventory/batches')
export class BatchesController {
    constructor(private readonly bus: BusService) {}

    @Get()
    findAll(
        @Query() query: FindBatchQueryDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<Paginated<BatchView>, FindBatchMsg>(
            BATCH_CMD.FIND_ALL,
            { q: query, actor },
        );
    }

    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.bus.send<BatchView, number>(
            BATCH_CMD.FIND_BY_ID,
            id,
        );
    }

    @Roles(Role.ADMIN, Role.MANAGER)
    @Post()
    create(
        @Body() dto: CreateBatchDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<BatchView, CreateBatchMsg>(
            BATCH_CMD.CREATE,
            { dto, actor },
        );
    }
}
