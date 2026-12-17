import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    DEVICE_EVT,
    DEVICE_EMPLOYEE_EVT,
    toLabel, Label,
    DeviceEventPayload,
    DeviceEmployeePayload,
} from '@app/shared';
import type { AuditDetail, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class DeviceEventsConsumer {
    private readonly logger = new Logger(DeviceEventsConsumer.name);

    constructor(
        private readonly auditsService: AuditsService
    ) {}

    @EventPattern(DEVICE_EVT.CREATED)
    async onDeviceCreated(@Payload() event: EventEnvelope<DeviceEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'device',
            action: 'create',
            entityType: 'devices',
            entityId: event.data.deviceId,
            entityLabel: event.data.deviceCode,
            summary: 'Thêm thiết bị',
        };
        await this.auditsService.create(event, auditSource);
    }
    
    // @EventPattern(DEVICE_EVT.UPDATED)

    @EventPattern(DEVICE_EMPLOYEE_EVT.CREATED)
    async onDeviceEmployeeCreated(@Payload() event: EventEnvelope<DeviceEmployeePayload>) {
        const auditSource: AuditDetail = {
            module: 'device',
            action: 'create',
            entityType: 'device_employee',
            entityId: event.data.id,
            entityLabel: event.data.deviceCode,
            summary: 'Cấp phát thiết bị cho nhân viên',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(DEVICE_EMPLOYEE_EVT.RETURNED)
    async onDeviceEmployeeReturned(@Payload() event: EventEnvelope<DeviceEmployeePayload>) {
        const auditSource: AuditDetail = {
            module: 'device',
            action: 'return',
            entityType: 'device_employee',
            entityId: event.data.id,
            entityLabel: event.data.deviceCode,
            summary: 'Thu hồi thiết bị đã cấp cho nhân viên',
        };
        await this.auditsService.create(event, auditSource);
    }
}
