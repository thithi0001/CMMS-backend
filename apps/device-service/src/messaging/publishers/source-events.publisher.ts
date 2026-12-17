import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, SERVICES, DEVICE_SOURCE_EVT,
    DeviceSourceEventPayload,
    DeviceSourceView,
} from '@app/shared';

@Injectable()
export class DeviceSourceEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(DeviceSourceEventsPublisher.name);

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

    created(s: DeviceSourceView, actor: JwtPayload) {
        this.publish<DeviceSourceEventPayload>(DEVICE_SOURCE_EVT.CREATED, {
            sourceId: s.id,
            sourceCode: s.code,
        }, actor);
    }

    updated(s: DeviceSourceView, changedFields: string[], actor: JwtPayload) {
        this.publish<DeviceSourceEventPayload>(DEVICE_SOURCE_EVT.UPDATED, {
            sourceId: s.id,
            sourceCode: s.code,
            changedFields
        }, actor);
    }

    deleted(s: DeviceSourceView, actor: JwtPayload) {
        this.publish<DeviceSourceEventPayload>(DEVICE_SOURCE_EVT.DELETED, {
            sourceId: s.id,
            sourceCode: s.code
        }, actor);
    }
}