import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, SERVICES, REQUIRE_ITEM_EVT,
    RequireItemEventPayload,
    RequireItemView,
} from '@app/shared';

@Injectable()
export class RequireItemEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(RequireItemEventsPublisher.name);

    constructor(
        @Inject(BUS_CLIENT) 
        private readonly bus: ClientProxy
    ) {}

    async onApplicationBootstrap() {
        await this.bus.connect();
    }
    
    private publish<T>(type: string, data: T, actor?: JwtPayload) {
        const event = buildEvent({ 
            type, source: SERVICES.INVENTORY, data, actor 
        });
        
        this.bus.emit(type, event).subscribe({
            error: (err) => this.logger.error(`Fail to publish ${type}: ${err?.message ?? err}`),
        });
    }

    created(r: RequireItemView, actor: JwtPayload) {
        this.publish<RequireItemEventPayload>(REQUIRE_ITEM_EVT.CREATED, {
            requireId: r.id,
            creatorId: r.creatorId,
            itemCode: r.item?.code
        }, actor);
    }

    updated(r: RequireItemView, changedFields: string[], actor: JwtPayload) {
        this.publish<RequireItemEventPayload>(REQUIRE_ITEM_EVT.UPDATED, {
            requireId: r.id,
            creatorId: r.creatorId,
            itemCode: r.item?.code,
            changedFields
        }, actor);
    }

    confirmed(r: RequireItemView, actor: JwtPayload) {
        this.publish<RequireItemEventPayload>(REQUIRE_ITEM_EVT.CONFIRMED, {
            requireId: r.id,
            creatorId: r.creatorId,
            itemCode: r.item?.code
        }, actor);
    }

    fulfilled(r: RequireItemView, actor: JwtPayload) {
        this.publish<RequireItemEventPayload>(REQUIRE_ITEM_EVT.FULFILLED, {
            requireId: r.id,
            creatorId: r.creatorId,
            itemCode: r.item?.code
        }, actor);
    }

    deleted(r: RequireItemView, actor: JwtPayload) {
        this.publish<RequireItemEventPayload>(REQUIRE_ITEM_EVT.DELETED, {
            requireId: r.id,
            creatorId: r.creatorId,
            itemCode: r.item?.code
        }, actor);
    }

}