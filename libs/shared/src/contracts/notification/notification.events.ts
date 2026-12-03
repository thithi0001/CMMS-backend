import type { NotificationBase } from './notification.types';

export interface NotificationSentPayload {
    notification: NotificationBase;
    receiverIds: number[]; // users.id
}