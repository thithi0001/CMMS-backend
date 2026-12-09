import { Module } from '@nestjs/common';
import { BatchesController } from './batches.controller';
import { ItemsController } from './items.controller';
import { InventorySourcesController } from './sources.controller';
import { RequireItemsController } from './require-items.controller';
import { UsageItemsController } from './usage-items.controller';

@Module({
    controllers: [
        InventorySourcesController,
        ItemsController,
        BatchesController,
        RequireItemsController,
        UsageItemsController,
    ],
})
export class InventoryModule {}
