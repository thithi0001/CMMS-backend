import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    RETRIEVE_DEVICE_EVT,
} from '@app/shared';
import type { EventEnvelope } from '@app/shared';

@Controller()
export class RetrieveDeviceEventsConsumer {
    private readonly logger = new Logger(RetrieveDeviceEventsConsumer.name);

    // @EventPattern(RETRIEVE_DEVICE_EVT.CREATED)
    // @EventPattern(RETRIEVE_DEVICE_EVT.DELETED)
    // @EventPattern(RETRIEVE_DEVICE_EVT.CONFIRMED)
}
