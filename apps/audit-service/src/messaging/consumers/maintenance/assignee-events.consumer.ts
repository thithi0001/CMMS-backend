import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    ASSIGNEE_EVT,
    toLabel, Label,
    AssigneeEventPayload,
} from '@app/shared';
import type { AuditDetail, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class AssigneeEventsConsumer {
    private readonly logger = new Logger(AssigneeEventsConsumer.name);

    constructor(
        private readonly auditsService: AuditsService
    ) {}
    
    @EventPattern(ASSIGNEE_EVT.CREATED)
    async onAssigneeCreated(@Payload() event: EventEnvelope<AssigneeEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'assignee',
            action: 'create',
            entityType: 'assignees',
            entityId: event.data.id,
            entityLabel: toLabel(Label.ASSIGNEE, event.data.id),
            summary: 'Phân công công việc',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(ASSIGNEE_EVT.DELETED)
    async onAssigneeDeleted(@Payload() event: EventEnvelope<AssigneeEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'assignee',
            action: 'delete',
            entityType: 'assignees',
            entityId: event.data.id,
            entityLabel: toLabel(Label.ASSIGNEE, event.data.id),
            summary: 'Xóa phân công công việc',
        };
        await this.auditsService.create(event, auditSource);
    }

}
