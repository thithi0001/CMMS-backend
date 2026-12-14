import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    ASSIGN_DEVICE_EVT, AssignDevicePayload, AssignDeviceView,
    buildEvent, BUS_CLIENT, SERVICES,
} from '@app/shared';

@Injectable()
export class AssignDevicesEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(AssignDevicesEventsPublisher.name);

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

    created(assign: AssignDeviceView, actor: JwtPayload) {
        this.publish<AssignDevicePayload>(ASSIGN_DEVICE_EVT.CREATED, {
            assignDeviceId: assign.id,
            creatorId: assign.creatorId,
        }, actor);
    }

    updated(assign: AssignDeviceView, changedFields: string[], actor: JwtPayload) {
        this.publish<AssignDevicePayload>(ASSIGN_DEVICE_EVT.UPDATED, {
            assignDeviceId: assign.id,
            creatorId: assign.creatorId,
            changedFields,
        }, actor);
    }

    confirmed(assign: AssignDeviceView, actor: JwtPayload) {
        this.publish<AssignDevicePayload>(ASSIGN_DEVICE_EVT.CONFIRMED, {
            assignDeviceId: assign.id,
            creatorId: assign.creatorId,
        }, actor);
    }

    deleted(assign: AssignDeviceView, actor: JwtPayload) {
        this.publish<AssignDevicePayload>(ASSIGN_DEVICE_EVT.DELETED, {
            assignDeviceId: assign.id,
            creatorId: assign.creatorId,
        }, actor);
    }
}
