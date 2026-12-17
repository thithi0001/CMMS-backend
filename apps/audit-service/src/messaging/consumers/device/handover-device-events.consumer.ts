import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    HANDOVER_DEVICE_EVT,
    toLabel, Label,
    HandoverDevicePayload,
} from '@app/shared';
import type { AuditDetail, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class HandoverDeviceEventsConsumer {
    private readonly logger = new Logger(HandoverDeviceEventsConsumer.name);

    constructor(
        private readonly auditsService: AuditsService
    ) {}

    @EventPattern(HANDOVER_DEVICE_EVT.CREATED)
    async onHandoverCreated(@Payload() event: EventEnvelope<HandoverDevicePayload>) {
        const auditSource: AuditDetail = {
            module: 'handover device',
            action: 'create',
            entityType: 'handover_devices',
            entityId: event.data.handoverDeviceId,
            entityLabel: toLabel(Label.HANDOVER_DEVICE, event.data.handoverDeviceId),
            summary: 'Tạo biên bản bàn giao thiết bị',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(HANDOVER_DEVICE_EVT.DELETED)
    async onHandoverDeleted(@Payload() event: EventEnvelope<HandoverDevicePayload>) {
        const auditSource: AuditDetail = {
            module: 'handover device',
            action: 'delete',
            entityType: 'handover_devices',
            entityId: event.data.handoverDeviceId,
            entityLabel: toLabel(Label.HANDOVER_DEVICE, event.data.handoverDeviceId),
            summary: 'Xóa biên bản bàn giao thiết bị',
        };
        await this.auditsService.create(event, auditSource);
    }
    
    @EventPattern(HANDOVER_DEVICE_EVT.CONFIRMED)
    async onHandoverConfirmed(@Payload() event: EventEnvelope<HandoverDevicePayload>) {
        const auditSource: AuditDetail = {
            module: 'handover device',
            action: 'confirm',
            entityType: 'handover_devices',
            entityId: event.data.handoverDeviceId,
            entityLabel: toLabel(Label.HANDOVER_DEVICE, event.data.handoverDeviceId),
            summary: 'Xác nhận biên bản bàn giao thiết bị',
        };
        await this.auditsService.create(event, auditSource);
    }
}
