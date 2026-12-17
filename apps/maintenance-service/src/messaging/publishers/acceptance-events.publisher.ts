import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, SERVICES, ACCEPTANCE_EVT,
    AcceptanceView, AcceptanceEventPayload,
} from '@app/shared';

@Injectable()
export class AcceptanceEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(AcceptanceEventsPublisher.name);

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

    created(a: AcceptanceView, actor: JwtPayload) {
        this.publish<AcceptanceEventPayload>(ACCEPTANCE_EVT.CREATED, {
            acceptanceId: a.id,
            creatorId: a.creatorId,
            taskId: a.taskId
        }, actor);
    }

    updated(a: AcceptanceView, changedFields: string[], actor: JwtPayload) {
        this.publish<AcceptanceEventPayload>(ACCEPTANCE_EVT.UPDATED, {
            acceptanceId: a.id,
            creatorId: a.creatorId,
            taskId: a.taskId,
            changedFields
        }, actor);
    }
    
    confirmed(a: AcceptanceView, changedFields: string[], actor: JwtPayload) {
        this.publish<AcceptanceEventPayload>(ACCEPTANCE_EVT.CONFIRMED, {
            acceptanceId: a.id,
            creatorId: a.creatorId,
            taskId: a.taskId,
            status: a.status,
            changedFields
        }, actor);
    }
    
    deleted(a: AcceptanceView, actor: JwtPayload) {
        this.publish<AcceptanceEventPayload>(ACCEPTANCE_EVT.DELETED, {
            acceptanceId: a.id,
            creatorId: a.creatorId,
            taskId: a.taskId
        }, actor);
    }
    
}