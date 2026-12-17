// task proposal 
// disposal proposal 
import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    TASK_PROPOSAL_EVT,
    DISPOSE_PROPOSAL_EVT,
    toLabel, Label,
    DisposeProposalEventPayload, 
    TaskProposalEventPayload,
} from '@app/shared';
import type { AuditDetail, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class ProposalEventsConsumer {
    private readonly logger = new Logger(ProposalEventsConsumer.name);
    
    constructor(
        private readonly auditsService: AuditsService
    ) {}
    
    @EventPattern(DISPOSE_PROPOSAL_EVT.CREATED)
    async onDisposeProposalCreated(@Payload() event: EventEnvelope<DisposeProposalEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'dispose proposal',
            action: 'create',
            entityType: 'dispose_proposals',
            entityId: event.data.proposalId,
            entityLabel: toLabel(Label.DISPOSE_PROPOSAL, event.data.proposalId),
            summary: 'Tạo đề xuất thanh lý thiết bị',
        };
        await this.auditsService.create(event, auditSource);
    }
    
    @EventPattern(DISPOSE_PROPOSAL_EVT.DELETED)
    async onDisposeProposalDeleted(@Payload() event: EventEnvelope<DisposeProposalEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'dispose proposal',
            action: 'delete',
            entityType: 'dispose_proposals',
            entityId: event.data.proposalId,
            entityLabel: toLabel(Label.DISPOSE_PROPOSAL, event.data.proposalId),
            summary: 'Xóa đề xuất thanh lý thiết bị',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(DISPOSE_PROPOSAL_EVT.CONFIRMED)
    async onDisposeProposalConfirmed(@Payload() event: EventEnvelope<DisposeProposalEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'dispose proposal',
            action: 'confirm',
            entityType: 'dispose_proposals',
            entityId: event.data.proposalId,
            entityLabel: toLabel(Label.DISPOSE_PROPOSAL, event.data.proposalId),
            summary: 'Phê duyệt đề xuất thanh lý thiết bị',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(TASK_PROPOSAL_EVT.CREATED)
    async onTaskProposalCreated(@Payload() event: EventEnvelope<TaskProposalEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'task proposal',
            action: 'create',
            entityType: 'task_proposals',
            entityId: event.data.proposalId,
            entityLabel: toLabel(Label.TASK_PROPOSAL, event.data.proposalId),
            summary: 'Tạo đề xuất điều chỉnh công việc',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(TASK_PROPOSAL_EVT.DELETED)
    async onTaskProposalDeleted(@Payload() event: EventEnvelope<TaskProposalEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'task proposal',
            action: 'delete',
            entityType: 'task_proposals',
            entityId: event.data.proposalId,
            entityLabel: toLabel(Label.TASK_PROPOSAL, event.data.proposalId),
            summary: 'Xóa đề xuất điều chỉnh công việc',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(TASK_PROPOSAL_EVT.CONFIRMED)
    async onTaskProposalConfirmed(@Payload() event: EventEnvelope<TaskProposalEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'task proposal',
            action: 'confirm',
            entityType: 'task_proposals',
            entityId: event.data.proposalId,
            entityLabel: toLabel(Label.TASK_PROPOSAL, event.data.proposalId),
            summary: 'Phê duyệt đề xuất điều chỉnh công việc',
        };
        await this.auditsService.create(event, auditSource);
    }
}
