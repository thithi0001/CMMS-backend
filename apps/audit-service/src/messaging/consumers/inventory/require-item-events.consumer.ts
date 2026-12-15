import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    REQUIRE_ITEM_EVT,
} from '@app/shared';
import { EventEnvelope } from '@app/shared';

@Controller()
export class RequireItemEventsConsumer {
    private readonly logger = new Logger(RequireItemEventsConsumer.name);

//    @EventPattern(REQUIRE_ITEM_EVT.CREATED)
//    @EventPattern(REQUIRE_ITEM_EVT.UPDATED)
//    @EventPattern(REQUIRE_ITEM_EVT.DELETED)
//    @EventPattern(REQUIRE_ITEM_EVT.CONFIRMED)
//    @EventPattern(REQUIRE_ITEM_EVT.FULFILLED)
}
