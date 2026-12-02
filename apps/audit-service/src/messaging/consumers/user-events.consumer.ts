import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    USER_EVT,
    DEPARTMENT_EVT,
    EMPLOYEE_EVT,
    EXPERTISE_EVT,
    PASSWORD_RESET_EVT,
} from '@app/shared';
import { EventEnvelope } from '@app/shared';

@Controller()
export class DeviceEventsConsumer {
    private readonly logger = new Logger(DeviceEventsConsumer.name);

   
}
