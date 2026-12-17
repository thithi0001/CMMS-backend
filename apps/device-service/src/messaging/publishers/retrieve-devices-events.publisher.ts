import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, RetrieveDevicePayload, RetrieveDeviceView,
    RETRIEVE_DEVICE_EVT, SERVICES,
} from '@app/shared';

@Injectable()
export class RetrieveDevicesEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(RetrieveDevicesEventsPublisher.name);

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

    created(retrieve: RetrieveDeviceView, actor: JwtPayload) {
        this.publish<RetrieveDevicePayload>(RETRIEVE_DEVICE_EVT.CREATED, {
            retrieveDeviceId: retrieve.id,
            deviceCode: retrieve.device.code,
            creatorId: retrieve.creatorId,
            actorRole: actor.roleCode // creator 
        }, actor);
    }

    updated(retrieve: RetrieveDeviceView, changedFields: string[], actor: JwtPayload) {
        this.publish<RetrieveDevicePayload>(RETRIEVE_DEVICE_EVT.UPDATED, {
            retrieveDeviceId: retrieve.id,
            deviceCode: retrieve.device.code,
            creatorId: retrieve.creatorId,
            changedFields,
            actorRole: actor.roleCode // creator 
        }, actor);
    }

    confirmed(retrieve: RetrieveDeviceView, actor: JwtPayload) {
        this.publish<RetrieveDevicePayload>(RETRIEVE_DEVICE_EVT.CONFIRMED, {
            retrieveDeviceId: retrieve.id,
            deviceCode: retrieve.device.code,
            creatorId: retrieve.creatorId,
            actorRole: actor.roleCode // confirmer 
        }, actor);
    }

    deleted(retrieve: RetrieveDeviceView, actor: JwtPayload) {
        this.publish<RetrieveDevicePayload>(RETRIEVE_DEVICE_EVT.DELETED, {
            retrieveDeviceId: retrieve.id,
            deviceCode: retrieve.device.code,
            creatorId: retrieve.creatorId,
            actorRole: actor.roleCode // creator 
        }, actor);
    }
}
