import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    RETRIEVE_DEVICE_EVT,
    toLabel, Label,
    RetrieveDevicePayload,
} from '@app/shared';
import type { AuditDetail, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class RetrieveDeviceEventsConsumer {
    private readonly logger = new Logger(RetrieveDeviceEventsConsumer.name);

    constructor(
        private readonly auditsService: AuditsService
    ) {}

    @EventPattern(RETRIEVE_DEVICE_EVT.CREATED)
    async onRetrieveCreated(@Payload() event: EventEnvelope<RetrieveDevicePayload>) {
        const auditSource: AuditDetail = {
            module: 'retrieve device',
            action: 'create',
            entityType: 'retrieve_devices',
            entityId: event.data.retrieveDeviceId,
            entityLabel: toLabel(Label.RETRIEVE_DEVICE, event.data.retrieveDeviceId),
            summary: 'Tạo yêu cầu thu hồi/hoàn trả thiết bị',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(RETRIEVE_DEVICE_EVT.DELETED)
    async onRetrieveDeleted(@Payload() event: EventEnvelope<RetrieveDevicePayload>) {
        const auditSource: AuditDetail = {
            module: 'retrieve device',
            action: 'delete',
            entityType: 'retrieve_devices',
            entityId: event.data.retrieveDeviceId,
            entityLabel: toLabel(Label.RETRIEVE_DEVICE, event.data.retrieveDeviceId),
            summary: 'Xóa yêu cầu thu hồi/hoàn trả thiết bị',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(RETRIEVE_DEVICE_EVT.CONFIRMED)
    async onRetrieveConfirmed(@Payload() event: EventEnvelope<RetrieveDevicePayload>) {
        const auditSource: AuditDetail = {
            module: 'retrieve device',
            action: 'confirm',
            entityType: 'retrieve_devices',
            entityId: event.data.retrieveDeviceId,
            entityLabel: toLabel(Label.RETRIEVE_DEVICE, event.data.retrieveDeviceId),
            summary: 'Xác nhận yêu cầu thu hồi/hoàn trả thiết bị',
        };
        await this.auditsService.create(event, auditSource);
    }

}
