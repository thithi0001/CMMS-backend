import { Injectable, Logger } from '@nestjs/common';
import {
    EventEnvelope,
    NotificationBase,
    NotificationSentPayload,
    NotificationTag,
    UserRoleChangedPayload,
} from '@app/shared';
import { Prisma } from '../../prisma/generated/client';
import { NotificationEventsPublisher } from '../../messaging/notification-events.publisher';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class NotificationDispatcherService {
    private readonly logger = new Logger(NotificationDispatcherService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly publisher: NotificationEventsPublisher,
    ) {}

    async dispatchUserRoleChanged(
        event: EventEnvelope<UserRoleChangedPayload>,
    ): Promise<void> {
        let notification;
        try {
            notification = await this.prisma.$transaction(async (transaction) => {
                const created = await transaction.notifications.create({
                    data: {
                        title: 'Vai trò tài khoản đã thay đổi',
                        tag: NotificationTag.INFORM,
                        content: `Vai trò của bạn đã được đổi từ ${event.data.oldRole} thành ${event.data.newRole}.`,
                        event_type: event.type,
                        ref_type: 'user',
                        ref_id: event.data.userId,
                        creator_id: event.actorId ?? null,
                        source_event_id: event.eventId,
                    },
                });

                await transaction.noti_users.create({
                    data: {
                        noti_id: created.id,
                        receiver_id: event.data.userId,
                    },
                });

                return created;
            });
        } catch (error) {
            if (this.isDuplicateSourceEvent(error)) {
                this.logger.log(`Skipping duplicate event ${event.eventId}`);
                return;
            }
            throw error;
        }

        const notificationBase: NotificationBase = {
            id: notification.id,
            title: notification.title,
            tag: notification.tag,
            content: notification.content,
            eventType: notification.event_type,
            refType: notification.ref_type,
            refId: notification.ref_id,
            creatorId: notification.creator_id,
            createdAt: notification.created_at?.toISOString() ?? null,
        };
        const payload: NotificationSentPayload = {
            notification: notificationBase,
            receiverIds: [event.data.userId],
        };

        this.publisher.sent(payload);
        this.logger.log(`Created notification for user ${event.data.userId} from event ${event.eventId}`);
    }

    private isDuplicateSourceEvent(error: unknown): boolean {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
            return false;
        }

        const target = error.meta?.target;
        return Array.isArray(target)
            ? target.includes('source_event_id')
            : typeof target === 'string' && target.includes('source_event_id');
    }
}
