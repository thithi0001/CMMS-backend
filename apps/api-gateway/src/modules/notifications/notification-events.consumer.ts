import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { NOTIFICATION_EVT, NotificationSentPayload } from '@app/shared';
import { NotificationStreamService } from './notification-stream.service';

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isNotificationSentPayload(value: unknown): value is NotificationSentPayload {
    if (!isRecord(value) || !isRecord(value.notification) || !Array.isArray(value.receiverIds)) {
        return false;
    }

    const notification = value.notification;
    return typeof notification.id === 'number'
        && Number.isSafeInteger(notification.id)
        && notification.id > 0
        && typeof notification.title === 'string'
        && value.receiverIds.every((id) => typeof id === 'number' && Number.isSafeInteger(id) && id > 0);
}

@Controller()
export class NotificationEventsConsumer {
    private readonly logger = new Logger(NotificationEventsConsumer.name);

    constructor(private readonly stream: NotificationStreamService) {}

    @EventPattern(NOTIFICATION_EVT.SENT)
    handle(@Payload() payload: unknown): void {
        if (!isNotificationSentPayload(payload)) {
            this.logger.warn(`Ignoring malformed ${NOTIFICATION_EVT.SENT} payload`);
            return;
        }

        try {
            this.stream.publish(payload);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            this.logger.error(`Failed to forward ${NOTIFICATION_EVT.SENT}: ${message}`);
        }
    }
}
