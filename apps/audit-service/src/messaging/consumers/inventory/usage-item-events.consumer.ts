import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    USAGE_ITEM_LIST_EVT,
} from '@app/shared';
import { EventEnvelope } from '@app/shared';

@Controller()
export class UsageItemEventsConsumer {
    private readonly logger = new Logger(UsageItemEventsConsumer.name);

    // @EventPattern(USAGE_ITEM_LIST_EVT.CREATED)
    // @EventPattern(USAGE_ITEM_LIST_EVT.UPDATED)
    // @EventPattern(USAGE_ITEM_LIST_EVT.BLOCKED)
}
