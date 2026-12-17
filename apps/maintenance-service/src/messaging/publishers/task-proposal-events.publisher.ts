import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, SERVICES, TASK_PROPOSAL_EVT,
    TaskProposalView, TaskProposalEventPayload,
} from '@app/shared';

@Injectable()
export class TaskProposalEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(TaskProposalEventsPublisher.name);

    constructor(
        @Inject(BUS_CLIENT) 
        private readonly bus: ClientProxy
    ) {}

    async onApplicationBootstrap() {
        await this.bus.connect();
    }
    
    private publish<T>(type: string, data: T, actor?: JwtPayload) {
        const event = buildEvent({ 
            type, source: SERVICES.MAINTENANCE, data, actor 
        });
        
        this.bus.emit(type, event).subscribe({
            error: (err) => this.logger.error(`Fail to publish ${type}: ${err?.message ?? err}`),
        });
    }

    created(t: TaskProposalView, actor: JwtPayload) {
        this.publish<TaskProposalEventPayload>(TASK_PROPOSAL_EVT.CREATED, {
            proposalId: t.id,
            creatorId: t.creatorId,
            taskId: t.taskId
        }, actor);
    }

    updated(t: TaskProposalView, changedFields: string[], actor: JwtPayload) {
        this.publish<TaskProposalEventPayload>(TASK_PROPOSAL_EVT.UPDATED, {
            proposalId: t.id,
            creatorId: t.creatorId,
            taskId: t.taskId,
            changedFields
        }, actor);
    }

    confirmed(t: TaskProposalView, actor: JwtPayload) {
        this.publish<TaskProposalEventPayload>(TASK_PROPOSAL_EVT.CONFIRMED, {
            proposalId: t.id,
            creatorId: t.creatorId,
            taskId: t.taskId
        }, actor);
    }
    
    deleted(t: TaskProposalView, actor: JwtPayload) {
        this.publish<TaskProposalEventPayload>(TASK_PROPOSAL_EVT.DELETED, {
            proposalId: t.id,
            creatorId: t.creatorId,
            taskId: t.taskId
        }, actor);
    }
    
}