import type { ListNotificationsQueryDto } from './notification.dto';
import type { NotificationTag } from './notification.enums';

export interface FindMyNotificationsMsg {
    userId: number;
    query: ListNotificationsQueryDto;
}

export interface UnreadCountMsg {
    userId: number;
}

export interface MarkReadMsg {
    id: number;
    userId: number;
}

export interface MarkAllReadMsg {
    userId: number;
    tag?: NotificationTag;
}

export interface FindSinceMsg {
    userId: number;
    afterId: number;
    limit: number;
}
