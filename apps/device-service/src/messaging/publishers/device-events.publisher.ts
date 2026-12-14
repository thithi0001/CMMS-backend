import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, SERVICES, DEVICE_EVT,
    DeviceView, DeviceEventPayload, DeviceStateChangePayload,
    DeviceState,
} from '@app/shared';

@Injectable()
export class DeviceEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(DeviceEventsPublisher.name);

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

    created(d: DeviceView, actor: JwtPayload) {
        this.publish<DeviceEventPayload>(DEVICE_EVT.CREATED, {
            deviceId: d.id,
            deviceCode: d.code
        }, actor);
    }

    updated(d: DeviceView, changedFields: string[], actor: JwtPayload) {
        this.publish<DeviceEventPayload>(DEVICE_EVT.UPDATED, {
            deviceId: d.id,
            deviceCode: d.code,
            changedFields
        }, actor);
    }

    stateChanged(d: DeviceView, oldState: DeviceState, actor: JwtPayload) {
        this.publish<DeviceStateChangePayload>(DEVICE_EVT.STATE_CHANGED, {
            deviceId: d.id,
            deviceCode: d.code,
            newState: d.state,
            oldState
        }, actor);
    }
}