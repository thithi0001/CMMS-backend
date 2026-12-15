import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    DAMAGE_REPORT_EVT,
} from '@app/shared';
import { EventEnvelope } from '@app/shared';

@Controller()
export class DamageReportEventsConsumer {
    private readonly logger = new Logger(DamageReportEventsConsumer.name);

//    @EventPattern(DAMAGE_REPORT_EVT.CREATED)
//    @EventPattern(DAMAGE_REPORT_EVT.UPDATED)
//    @EventPattern(DAMAGE_REPORT_EVT.DELETED)
//    @EventPattern(DAMAGE_REPORT_EVT.CONFIRMED)
}
