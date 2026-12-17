import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, SERVICES, USAGE_ITEM_LIST_EVT,
    UsageItemListEventPayload,
    UsageItemView,
} from '@app/shared';

@Injectable()
export class UsageItemEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(UsageItemEventsPublisher.name);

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

    created(u: UsageItemView, actor: JwtPayload) {
        this.publish<UsageItemListEventPayload>(USAGE_ITEM_LIST_EVT.CREATED, {
            listId: u.id,
            creatorId: u.creatorId,
            totalItem: u.details.length
        }, actor);
    }

    itemsUpdated(u: UsageItemView, updatedItems: number[], actor: JwtPayload) {
        this.publish<UsageItemListEventPayload>(USAGE_ITEM_LIST_EVT.UPDATED, {
            listId: u.id,
            creatorId: u.creatorId,
            totalItem: u.details.length,
            updatedItems
        }, actor);
    }
    
    blocked(u: UsageItemView, actor: JwtPayload) {
        this.publish<UsageItemListEventPayload>(USAGE_ITEM_LIST_EVT.BLOCKED, {
            listId: u.id,
            creatorId: u.creatorId,
            totalItem: u.details.length
        }, actor);
    }
}