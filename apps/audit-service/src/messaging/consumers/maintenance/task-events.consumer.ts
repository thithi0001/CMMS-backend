import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    TASK_EVT,
} from '@app/shared';
import { EventEnvelope } from '@app/shared';

@Controller()
export class TaskEventsConsumer {
    private readonly logger = new Logger(TaskEventsConsumer.name);

    // @EventPattern(TASK_EVT.CREATED)
    // @EventPattern(TASK_EVT.DELETED)
    // @EventPattern(TASK_EVT.STAGE_CHANGED)
    // @EventPattern(TASK_EVT.TICKET_ATTACHED)
    // @EventPattern(TASK_EVT.DEVICE_ATTACHED)
}
