import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { NOTIFICATION_CMD } from '@app/shared';
import type {
    FindMyNotificationsMsg,
    FindSinceMsg,
    MarkAllReadMsg,
    MarkReadMsg,
    UnreadCountMsg,
} from '@app/shared';
import { NotificationsService } from './notifications.service';

@Controller()
export class NotificationsController {
    constructor(private readonly notifications: NotificationsService) {}

    @MessagePattern(NOTIFICATION_CMD.FIND_MINE)
    findMine(@Payload() message: FindMyNotificationsMsg) {
        return this.notifications.findMine(message);
    }

    @MessagePattern(NOTIFICATION_CMD.UNREAD_COUNT)
    unreadCount(@Payload() message: UnreadCountMsg) {
        return this.notifications.unreadCount(message);
    }

    @MessagePattern(NOTIFICATION_CMD.MARK_READ)
    markRead(@Payload() message: MarkReadMsg) {
        return this.notifications.markRead(message);
    }

    @MessagePattern(NOTIFICATION_CMD.MARK_ALL_READ)
    markAllRead(@Payload() message: MarkAllReadMsg) {
        return this.notifications.markAllRead(message);
    }

    @MessagePattern(NOTIFICATION_CMD.FIND_SINCE)
    findSince(@Payload() message: FindSinceMsg) {
        return this.notifications.findSince(message);
    }
}
