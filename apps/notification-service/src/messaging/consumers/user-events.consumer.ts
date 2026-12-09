import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import {
    EventEnvelope,
    SERVICES,
    USER_EVT,
    UserRoleChangedPayload,
} from '@app/shared';
import { NotificationDispatcherService } from '../../modules/notifications/notification-dispatcher.service';

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isRoleChangedEvent(value: unknown): value is EventEnvelope<UserRoleChangedPayload> {
    if (!isRecord(value) || !isRecord(value.data)) return false;
    const data = value.data;
    return typeof value.eventId === 'string'
        && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.eventId)
        && value.type === USER_EVT.ROLE_CHANGED
        && value.source === SERVICES.USER
        && typeof data.userId === 'number'
        && Number.isInteger(data.userId)
        && data.userId > 0
        && typeof data.username === 'string'
        && typeof data.oldRole === 'string'
        && data.oldRole.length > 0
        && typeof data.newRole === 'string'
        && data.newRole.length > 0;
}

@Controller()
export class UserEventsConsumer {
    private readonly logger = new Logger(UserEventsConsumer.name);

    constructor(private readonly dispatcher: NotificationDispatcherService) {}

    @EventPattern(USER_EVT.ROLE_CHANGED)
    async roleChanged(@Payload() event: unknown): Promise<void> {
        if (!isRoleChangedEvent(event)) {
            this.logger.warn('Ignoring malformed evt.user.role_changed event');
            return;
        }

        try {
            await this.dispatcher.dispatchUserRoleChanged(event);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            this.logger.error(
                `Failed to process event ${event.eventId} (${event.type}): ${message}`,
                error instanceof Error ? error.stack : undefined,
            );
        }
    }
}
