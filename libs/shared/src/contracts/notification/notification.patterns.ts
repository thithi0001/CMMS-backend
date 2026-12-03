export const NOTIFICATION_CMD = {
    FIND_MINE: 'cmd.notification.find_mine',
    UNREAD_COUNT: 'cmd.notification.unread_count',
    MARK_READ: 'cmd.notification.mark_read',
    MARK_ALL_READ: 'cmd.notification.mark_all_read',
    FIND_SINCE: 'cmd.notification.find_since',
} as const;

export const NOTIFICATION_EVT = {
    SENT: 'evt.notification.sent',
    FAILED: 'evt.notification.failed',
} as const;