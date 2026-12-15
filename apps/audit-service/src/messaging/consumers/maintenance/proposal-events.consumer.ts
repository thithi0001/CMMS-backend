// task proposal 
// disposal proposal 
import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    TASK_PROPOSAL_EVT,
    DISPOSE_PROPOSAL_EVT,
} from '@app/shared';
import { EventEnvelope } from '@app/shared';

@Controller()
export class ProposalEventsConsumer {
    private readonly logger = new Logger(ProposalEventsConsumer.name);

    // @EventPattern(DISPOSE_PROPOSAL_EVT.CREATED)
    // @EventPattern(DISPOSE_PROPOSAL_EVT.DELETED)
    // @EventPattern(DISPOSE_PROPOSAL_EVT.CONFIRMED)
    // @EventPattern(TASK_PROPOSAL_EVT.CREATED)
    // @EventPattern(TASK_PROPOSAL_EVT.DELETED)
    // @EventPattern(TASK_PROPOSAL_EVT.CONFIRMED)
}
