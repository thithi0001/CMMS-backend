import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    TASK_EVT,
    toLabel, Label, 
    TaskEventPayload,
    TaskStageChangePayload,
    TaskAttachmentPayload,
} from '@app/shared';
import type { AuditDetail, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class TaskEventsConsumer {
    private readonly logger = new Logger(TaskEventsConsumer.name);
    
    constructor(
        private readonly auditsService: AuditsService
    ) {}
    
    @EventPattern(TASK_EVT.CREATED)
    async onTaskCreated(@Payload() event: EventEnvelope<TaskEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'task',
            action: 'create',
            entityType: 'tasks',
            entityId: event.data.taskId,
            entityLabel: toLabel(Label.TASK, event.data.taskId),
            summary: 'Tạo công việc',
        };
        await this.auditsService.create(event, auditSource);
    }
    
    @EventPattern(TASK_EVT.DELETED)
    async onTaskDeleted(@Payload() event: EventEnvelope<TaskEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'task',
            action: 'delete',
            entityType: 'tasks',
            entityId: event.data.taskId,
            entityLabel: toLabel(Label.TASK, event.data.taskId),
            summary: 'Xóa công việc',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(TASK_EVT.STAGE_CHANGED)
    async onTaskStageChanged(@Payload() event: EventEnvelope<TaskStageChangePayload>) {
        const auditSource: AuditDetail = {
            module: 'task',
            action: 'change stage',
            entityType: 'tasks',
            entityId: event.data.taskId,
            entityLabel: toLabel(Label.TASK, event.data.taskId),
            summary: 'Cập nhật tiến độ công việc',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(TASK_EVT.TICKET_ATTACHED)
    async onTicketAttached(@Payload() event: EventEnvelope<TaskAttachmentPayload>) {
        const auditSource: AuditDetail = {
            module: 'task',
            action: 'attach ticket',
            entityType: 'tasks',
            entityId: event.data.taskId,
            entityLabel: toLabel(Label.TASK, event.data.taskId),
            summary: 'Đính kèm phiếu báo hỏng vào công việc',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(TASK_EVT.DEVICE_ATTACHED)
    async onDeviceAttached(@Payload() event: EventEnvelope<TaskAttachmentPayload>) {
        const auditSource: AuditDetail = {
            module: 'task',
            action: 'attach device',
            entityType: 'tasks',
            entityId: event.data.taskId,
            entityLabel: toLabel(Label.TASK, event.data.taskId),
            summary: 'Đính kèm thiết bị vào công việc',
        };
        await this.auditsService.create(event, auditSource);
    }
}
