export const NotificationTag = {
    USER: 'user',
    TICKET: 'ticket',
    TASK: 'task',
    DEVICE: 'device',
    INVENTORY: 'inventory',
    INFORM: 'inform',
    OTHER: 'other',
} as const;
export type NotificationTag = (typeof NotificationTag)[keyof typeof NotificationTag];

