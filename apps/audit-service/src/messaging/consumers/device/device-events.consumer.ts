import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    DEVICE_EVT,
    DEVICE_EMPLOYEE_EVT,
} from '@app/shared';
import type { EventEnvelope } from '@app/shared';

@Controller()
export class DeviceEventsConsumer {
    private readonly logger = new Logger(DeviceEventsConsumer.name);

    // @EventPattern(DEVICE_EVT.CREATED)
    // @EventPattern(DEVICE_EVT.UPDATED)
    // @EventPattern(DEVICE_EMPLOYEE_EVT.CREATED)
    // @EventPattern(DEVICE_EMPLOYEE_EVT.RETURNED)
}
