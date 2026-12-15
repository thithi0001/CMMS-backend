import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    ACCEPTANCE_EVT,
} from '@app/shared';
import { EventEnvelope } from '@app/shared';

@Controller()
export class AcceptanceEventsConsumer {
    private readonly logger = new Logger(AcceptanceEventsConsumer.name);

    // @EventPattern(ACCEPTANCE_EVT.CREATED)
    // @EventPattern(ACCEPTANCE_EVT.UPDATED)
    // @EventPattern(ACCEPTANCE_EVT.DELETED)
    // @EventPattern(ACCEPTANCE_EVT.CONFIRMED)
}
