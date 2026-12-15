import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    USER_EVT, 
    UserRoleChangedPayload,
    UserUpdatedPayload,
    UserEventPayload,
    stripTimeFromAuditChanges,
    AuditSeverity,
} from '@app/shared';
import type { AuditDetail, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class UserEventsConsumer {
    private readonly logger = new Logger(UserEventsConsumer.name);

    constructor(
        private readonly auditsService: AuditsService
    ) {}

    @EventPattern(USER_EVT.CREATED)
    async onUserCreated(@Payload() event: EventEnvelope<UserEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'user',
            action: 'create',
            entityType: 'users',
            entityId: event.data.userId,
            entityLabel: event.data.username,
            summary: 'Thêm người dùng mới',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(USER_EVT.ROLE_CHANGED)
    async onUserRoleChanged(@Payload() event: EventEnvelope<UserRoleChangedPayload>) {
        const auditSource: AuditDetail = {
            module: 'user',
            action: 'change role',
            entityType: 'users',
            entityId: event.data.userId,
            entityLabel: event.data.username,
            summary: 'Đổi vai trò người dùng',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(USER_EVT.UPDATED)
    async onUserUpdated(@Payload() event: EventEnvelope<UserUpdatedPayload>) {
        const auditSource: AuditDetail = {
            module: 'user',
            action: 'update',
            entityType: 'users',
            entityId: event.data.userId,
            entityLabel: event.data.username,
            summary: 'Cập nhật thông tin người dùng',
            changes: stripTimeFromAuditChanges(event.data.changes, ['dob']),
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(USER_EVT.DEACTIVATED)
    async onUserDeactivated(@Payload() event: EventEnvelope<UserEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'user',
            action: 'deactivate',
            severity: AuditSeverity.CRITICAL,
            entityType: 'users',
            entityId: event.data.userId,
            entityLabel: event.data.username,
            summary: 'Vô hiệu hóa người dùng',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(USER_EVT.ACTIVATED)
    async onUserActivated(@Payload() event: EventEnvelope<UserEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'user',
            action: 'activate',
            severity: AuditSeverity.CRITICAL,
            entityType: 'users',
            entityId: event.data.userId,
            entityLabel: event.data.username,
            summary: 'Kích hoạt người dùng',
        };
        await this.auditsService.create(event, auditSource);
    }
}
