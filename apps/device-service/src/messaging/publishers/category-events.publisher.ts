import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, SERVICES, CATEGORY_EVT,
    CategoryView,
    CategoryEventPayload,
} from '@app/shared';

@Injectable()
export class CategoryEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(CategoryEventsPublisher.name);

    constructor(
        @Inject(BUS_CLIENT) 
        private readonly bus: ClientProxy
    ) {}

    async onApplicationBootstrap() {
        await this.bus.connect();
    }
    
    private publish<T>(type: string, data: T, actor?: JwtPayload) {
        const event = buildEvent({ 
            type, source: SERVICES.DEVICE, data, actor 
        });
        
        this.bus.emit(type, event).subscribe({
            error: (err) => this.logger.error(`Fail to publish ${type}: ${err?.message ?? err}`),
        });
    }

    created(c: CategoryView, actor: JwtPayload) {
        this.publish<CategoryEventPayload>(CATEGORY_EVT.CREATED, {
            categoryId: c.id,
            categoryCode: c.code
        }, actor);
    }

    updated(c: CategoryView, changedFields: string[], actor: JwtPayload) {
        this.publish<CategoryEventPayload>(CATEGORY_EVT.UPDATED, {
            categoryId: c.id,
            categoryCode: c.code,
            changedFields
        }, actor);
    }

    deleted(c: CategoryView, actor: JwtPayload) {
        this.publish<CategoryEventPayload>(CATEGORY_EVT.DELETED, {
            categoryId: c.id,
            categoryCode: c.code
        }, actor);
    }

}