import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    ASSIGNEE_EVT,
} from '@app/shared';
import { EventEnvelope } from '@app/shared';

@Controller()
export class AssigneeEventsConsumer {
    private readonly logger = new Logger(AssigneeEventsConsumer.name);

//    @EventPattern(ASSIGNEE_EVT.CREATED)
//    @EventPattern(ASSIGNEE_EVT.DELETED)
}
