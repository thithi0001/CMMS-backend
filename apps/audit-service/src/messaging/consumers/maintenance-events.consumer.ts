import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    TICKET_EVT,
    TASK_EVT,
    ASSIGNEE_EVT,
    TASK_PROPOSAL_EVT,
    DAMAGE_REPORT_EVT,
    DISPOSE_DEVICE_EVT,
    ACCEPTANCE_EVT,
} from '@app/shared';
import { EventEnvelope } from '@app/shared';

@Controller()
export class MaintenanceEventsConsumer {
    private readonly logger = new Logger(MaintenanceEventsConsumer.name);

    
}
