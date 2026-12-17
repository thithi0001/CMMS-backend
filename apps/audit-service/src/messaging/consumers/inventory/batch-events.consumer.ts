import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    BATCH_EVT,
    BatchEventPayload,
} from '@app/shared';
import type { AuditDetail, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class BatchEventsConsumer {
    private readonly logger = new Logger(BatchEventsConsumer.name);

    constructor(
        private readonly auditsService: AuditsService
    ) { }

    @EventPattern(BATCH_EVT.CREATED)
    async onBatchCreated(@Payload() event: EventEnvelope<BatchEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'inventory batch',
            action: 'create',
            entityType: 'batches',
            entityId: event.data.batchId,
            entityLabel: event.data.itemCode,
            summary: 'Nhập thêm vật tư',
        };
        await this.auditsService.create(event, auditSource);
    }

}
