import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    HANDOVER_DEVICE_EVT,
} from '@app/shared';
import type { EventEnvelope } from '@app/shared';

@Controller()
export class HandoverDeviceEventsConsumer {
    private readonly logger = new Logger(HandoverDeviceEventsConsumer.name);

    // @EventPattern(HANDOVER_DEVICE_EVT.CREATED)
    // @EventPattern(HANDOVER_DEVICE_EVT.DELETED)
    // @EventPattern(HANDOVER_DEVICE_EVT.CONFIRMED)
}
