import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, SERVICES, DISPOSE_PROPOSAL_EVT,
    DisposeProposalView, DisposeProposalEventPayload,
} from '@app/shared';

@Injectable()
export class DisposeProposalEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(DisposeProposalEventsPublisher.name);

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

    created(d: DisposeProposalView, actor: JwtPayload) {
        this.publish<DisposeProposalEventPayload>(DISPOSE_PROPOSAL_EVT.CREATED, {
            proposalId: d.id,
            creatorId: d.creatorId,
            taskId: d.taskId
        }, actor);
    }

    updated(d: DisposeProposalView, changedFields: string[], actor: JwtPayload) {
        this.publish<DisposeProposalEventPayload>(DISPOSE_PROPOSAL_EVT.UPDATED, {
            proposalId: d.id,
            creatorId: d.creatorId,
            taskId: d.taskId,
            changedFields
        }, actor);
    }
    
    confirmed(d: DisposeProposalView, actor: JwtPayload) {
        this.publish<DisposeProposalEventPayload>(DISPOSE_PROPOSAL_EVT.CONFIRMED, {
            proposalId: d.id,
            creatorId: d.creatorId,
            taskId: d.taskId
        }, actor);
    }
    
    deleted(d: DisposeProposalView, actor: JwtPayload) {
        this.publish<DisposeProposalEventPayload>(DISPOSE_PROPOSAL_EVT.DELETED, {
            proposalId: d.id,
            creatorId: d.creatorId,
            taskId: d.taskId
        }, actor);
    }
    
}