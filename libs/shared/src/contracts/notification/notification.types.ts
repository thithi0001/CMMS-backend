import { NotificationTag } from "./notification.enums";

export interface NotificationBase {
    id: number;
    title: string;
    tag: NotificationTag;
    content: string | null;
    eventType: string | null;
    refType: string | null;
    refId: number | null;
    creatorId: number | null; // users.id
    createdAt: string | null;
}

export interface NotificationView extends NotificationBase {
    isRead: boolean;
    readAt: string | null;
}

export interface CursorPage<T> {
    items: T[];
    nextCursor: number | null;
}

export interface MarkReadResult {
    updated: number;
    unreadCount: number;
}