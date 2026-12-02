import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    INVENTORY_SOURCE_EVT, 
    ITEM_EVT,
    BATCH_EVT,
    REQUIRE_ITEM_EVT,
    USAGE_ITEM_LIST_EVT,
} from '@app/shared';
import { EventEnvelope } from '@app/shared';

@Controller()
export class InventoryEventsConsumer {
    private readonly logger = new Logger(InventoryEventsConsumer.name);

}
