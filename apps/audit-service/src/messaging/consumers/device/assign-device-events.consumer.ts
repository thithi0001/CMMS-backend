import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    ASSIGN_DEVICE_EVT,
    toLabel, Label,
    AssignDevicePayload,
} from '@app/shared';
import type { AuditDetail, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class AssignDeviceEventsConsumer {
    private readonly logger = new Logger(AssignDeviceEventsConsumer.name);

    constructor(
        private readonly auditsService: AuditsService
    ) {}

    @EventPattern(ASSIGN_DEVICE_EVT.CREATED)
    async onAssignDeviceCreated(@Payload() event: EventEnvelope<AssignDevicePayload>) {
        const auditSource: AuditDetail = {
            module: 'assign device',
            action: 'create',
            entityType: 'assign_devices',
            entityId: event.data.assignDeviceId,
            entityLabel: toLabel(Label.ASSIGN_DEVICE, event.data.assignDeviceId),
            summary: 'Tạo yêu cầu cấp phát thiết bị',
        };
        await this.auditsService.create(event, auditSource);
    }

    // @EventPattern(ASSIGN_DEVICE_EVT.UPDATED)
    // async onAssignDeviceUpdated(@Payload() event: EventEnvelope<AssignDevicePayload>) {
    //     const auditSource: AuditDetail = {
    //         module: 'assign device',
    //         action: 'update',
    //         entityType: 'assign_devices',
    //         entityId: event.data.assignDeviceId,
    //         entityLabel: toLabel(Label.ASSIGN_DEVICE, event.data.assignDeviceId),
    //         summary: 'Cập nhật yêu cầu cấp phát thiết bị',
    //     };
    //     await this.auditsService.create(event, auditSource);
    // }

    @EventPattern(ASSIGN_DEVICE_EVT.DELETED)
    async onAssignDeviceDeleted(@Payload() event: EventEnvelope<AssignDevicePayload>) {
        const auditSource: AuditDetail = {
            module: 'assign device',
            action: 'delete',
            entityType: 'assign_devices',
            entityId: event.data.assignDeviceId,
            entityLabel: toLabel(Label.ASSIGN_DEVICE, event.data.assignDeviceId),
            summary: 'Xóa yêu cầu cấp phát thiết bị',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(ASSIGN_DEVICE_EVT.CONFIRMED)
    async onAssignDeviceConfirmed(@Payload() event: EventEnvelope<AssignDevicePayload>) {
        const auditSource: AuditDetail = {
            module: 'assign device',
            action: 'confirm',
            entityType: 'assign_devices',
            entityId: event.data.assignDeviceId,
            entityLabel: toLabel(Label.ASSIGN_DEVICE, event.data.assignDeviceId),
            summary: 'Phê duyệt yêu cầu cấp phát thiết bị',
        };
        await this.auditsService.create(event, auditSource);
    }
}
