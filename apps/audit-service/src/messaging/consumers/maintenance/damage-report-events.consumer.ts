import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    DAMAGE_REPORT_EVT,
    toLabel, Label,
} from '@app/shared';
import type { AuditDetail, DamageReportEventPayload, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class DamageReportEventsConsumer {
    private readonly logger = new Logger(DamageReportEventsConsumer.name);
    
    constructor(
        private readonly auditsService: AuditsService
    ) {}
    
    @EventPattern(DAMAGE_REPORT_EVT.CREATED)
    async onDamageReportCreated(@Payload() event: EventEnvelope<DamageReportEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'damage report',
            action: 'create',
            entityType: 'damage_reports',
            entityId: event.data.reportId,
            entityLabel: toLabel(Label.DAMAGE_REPORT, event.data.reportId),
            summary: 'Tạo biên bản xác định hư hỏng',
        };
        await this.auditsService.create(event, auditSource);
    }
    // @EventPattern(DAMAGE_REPORT_EVT.UPDATED)
   
    @EventPattern(DAMAGE_REPORT_EVT.DELETED)
    async onDamageReportDeleted(@Payload() event: EventEnvelope<DamageReportEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'damage report',
            action: 'delete',
            entityType: 'damage_reports',
            entityId: event.data.reportId,
            entityLabel: toLabel(Label.DAMAGE_REPORT, event.data.reportId),
            summary: 'Xóa biên bản xác định hư hỏng',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(DAMAGE_REPORT_EVT.CONFIRMED)
    async onDamageReportConfirmed(@Payload() event: EventEnvelope<DamageReportEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'damage report',
            action: 'confirm',
            entityType: 'damage_reports',
            entityId: event.data.reportId,
            entityLabel: toLabel(Label.DAMAGE_REPORT, event.data.reportId),
            summary: 'Phê duyệt biên bản xác định hư hỏng',
        };
        await this.auditsService.create(event, auditSource);
    }
}
