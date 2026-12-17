import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    ACCEPTANCE_EVT,
    AcceptanceEventPayload,
    toLabel, Label
} from '@app/shared';
import type { AuditDetail, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class AcceptanceEventsConsumer {
    private readonly logger = new Logger(AcceptanceEventsConsumer.name);

    constructor(
        private readonly auditsService: AuditsService
    ) {}

    @EventPattern(ACCEPTANCE_EVT.CREATED)
    async onAcceptanceCreated(@Payload() event: EventEnvelope<AcceptanceEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'acceptance',
            action: 'create',
            entityType: 'acceptance_reports',
            entityId: event.data.acceptanceId,
            entityLabel: toLabel(Label.ACCEPTANCE, event.data.acceptanceId),
            summary: 'Tạo yêu cầu nghiệm thu',
        };
        await this.auditsService.create(event, auditSource);
    }

    // @EventPattern(ACCEPTANCE_EVT.UPDATED)
    
    @EventPattern(ACCEPTANCE_EVT.DELETED)
    async onAcceptanceDeleted(@Payload() event: EventEnvelope<AcceptanceEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'acceptance',
            action: 'delete',
            entityType: 'acceptance_reports',
            entityId: event.data.acceptanceId,
            entityLabel: toLabel(Label.ACCEPTANCE, event.data.acceptanceId),
            summary: 'Xóa yêu cầu nghiệm thu',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(ACCEPTANCE_EVT.CONFIRMED)
    async onAcceptanceConfirmed(@Payload() event: EventEnvelope<AcceptanceEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'acceptance',
            action: 'confirm',
            entityType: 'acceptance_reports',
            entityId: event.data.acceptanceId,
            entityLabel: toLabel(Label.ACCEPTANCE, event.data.acceptanceId),
            summary: 'Phê duyệt yêu cầu nghiệm thu',
        };
        await this.auditsService.create(event, auditSource);
    }
}
