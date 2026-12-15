import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    ASSIGN_DEVICE_EVT,
} from '@app/shared';
import type { EventEnvelope } from '@app/shared';

@Controller()
export class AssignDeviceEventsConsumer {
    private readonly logger = new Logger(AssignDeviceEventsConsumer.name);

    // @EventPattern(ASSIGN_DEVICE_EVT.CREATED)
    // @EventPattern(ASSIGN_DEVICE_EVT.CONFIRMED)
}
