import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, DisposeDevicePayload, DisposeDeviceView,
    DISPOSE_DEVICE_EVT, SERVICES,
} from '@app/shared';

@Injectable()
export class DisposeDevicesEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(DisposeDevicesEventsPublisher.name);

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

    disposed(disposal: DisposeDeviceView, actor: JwtPayload) {
        this.publish<DisposeDevicePayload>(DISPOSE_DEVICE_EVT.DISPOSED, {
            deviceId: disposal.id,
            deviceCode: disposal.deviceCode,
            creatorId: disposal.creatorId,
        }, actor);
    }
}
