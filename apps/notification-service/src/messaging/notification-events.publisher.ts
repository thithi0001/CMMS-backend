import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
    buildEvent,
    BUS_CLIENT,
    NotificationSentPayload,
    NOTIFICATION_EVT,
    SERVICES,
} from '@app/shared';

@Injectable()
export class NotificationEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(NotificationEventsPublisher.name);

    constructor(@Inject(BUS_CLIENT) private readonly bus: ClientProxy) {}

    async onApplicationBootstrap(): Promise<void> {
        await this.bus.connect();
    }

    sent(payload: NotificationSentPayload): void {
        const event = buildEvent({
            type: NOTIFICATION_EVT.SENT,
            source: SERVICES.NOTIFICATION,
            data: payload,
        });

        this.bus.emit(NOTIFICATION_EVT.SENT, event).subscribe({
            error: (error: unknown) => {
                const message = error instanceof Error ? error.message : String(error);
                this.logger.error(`Failed to publish ${NOTIFICATION_EVT.SENT}: ${message}`);
            },
        });
    }
}
