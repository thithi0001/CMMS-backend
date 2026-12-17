import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, HandoverDevicePayload, HandoverDeviceView,
    HANDOVER_DEVICE_EVT, SERVICES,
} from '@app/shared';

@Injectable()
export class HandoverDevicesEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(HandoverDevicesEventsPublisher.name);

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

    created(handover: HandoverDeviceView, actor: JwtPayload) {
        this.publish<HandoverDevicePayload>(HANDOVER_DEVICE_EVT.CREATED, {
            handoverDeviceId: handover.id,
            deviceCode: handover.device.code,
            creatorId: handover.creatorId,
            taskId: handover.taskId
        }, actor);
    }

    updated(handover: HandoverDeviceView, changedFields: string[], actor: JwtPayload) {
        this.publish<HandoverDevicePayload>(HANDOVER_DEVICE_EVT.UPDATED, {
            handoverDeviceId: handover.id,
            deviceCode: handover.device.code,
            creatorId: handover.creatorId,
            taskId: handover.taskId,
            changedFields,
        }, actor);
    }

    confirmed(handover: HandoverDeviceView, actor: JwtPayload) {
        this.publish<HandoverDevicePayload>(HANDOVER_DEVICE_EVT.CONFIRMED, {
            handoverDeviceId: handover.id,
            deviceCode: handover.device.code,
            creatorId: handover.creatorId,
            taskId: handover.taskId
        }, actor);
    }

    deleted(handover: HandoverDeviceView, actor: JwtPayload) {
        this.publish<HandoverDevicePayload>(HANDOVER_DEVICE_EVT.DELETED, {
            handoverDeviceId: handover.id,
            deviceCode: handover.device.code,
            creatorId: handover.creatorId,
            taskId: handover.taskId,
        }, actor);
    }
}
