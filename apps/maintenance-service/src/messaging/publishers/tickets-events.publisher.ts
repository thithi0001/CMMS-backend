import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, SERVICES, TICKET_EVT,
    TicketEventPayload,
    TicketView,
} from '@app/shared';

@Injectable()
export class TicketEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(TicketEventsPublisher.name);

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

    created(t: TicketView, actor: JwtPayload) {
        this.publish<TicketEventPayload>(TICKET_EVT.CREATED, {
            ticketId: t.id,
            creatorId: t.creatorId,
            deviceId: t.deviceId
        }, actor);
    }

    updated(t: TicketView, changedFields: string[], actor: JwtPayload) {
        this.publish<TicketEventPayload>(TICKET_EVT.UPDATED, {
            ticketId: t.id,
            creatorId: t.creatorId,
            deviceId: t.deviceId,
            changedFields
        }, actor);
    }
    
    confirmed(t: TicketView, actor: JwtPayload) {
        this.publish<TicketEventPayload>(TICKET_EVT.CONFIRMED, {
            ticketId: t.id,
            creatorId: t.creatorId,
            deviceId: t.deviceId,
            confirmerId: t.confirmerId
        }, actor);
    }

    resolved(t: TicketView, actor: JwtPayload) {
        this.publish<TicketEventPayload>(TICKET_EVT.RESOLVED, {
            ticketId: t.id,
            creatorId: t.creatorId,
            deviceId: t.deviceId,
            confirmerId: t.confirmerId
        }, actor);
    }

    deleted(t: TicketView, actor: JwtPayload) {
        this.publish<TicketEventPayload>(TICKET_EVT.DELETED, {
            ticketId: t.id,
            creatorId: t.creatorId,
            deviceId: t.deviceId
        }, actor);
    }
}