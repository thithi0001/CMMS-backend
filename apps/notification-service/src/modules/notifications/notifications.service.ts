import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
    FindMyNotificationsMsg,
    FindSinceMsg,
    ListNotificationsQueryDto,
    MarkAllReadMsg,
    MarkReadMsg,
    MarkReadResult,
    NotificationTag,
    NotificationView,
    UnreadCountMsg,
    CursorPage,
} from '@app/shared';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';

type NotificationUserRow = Prisma.noti_usersGetPayload<{
    include: { notifications: true };
}>;

@Injectable()
export class NotificationsService {
    constructor(private readonly prisma: PrismaService) {}

    async findMine({ userId, query }: FindMyNotificationsMsg): Promise<CursorPage<NotificationView>> {
        this.assertUserId(userId);
        this.assertListQuery(query);

        const limit = query.limit ?? 20;
        const rows = await this.prisma.noti_users.findMany({
            where: {
                receiver_id: userId,
                ...(query.cursor !== undefined && { noti_id: { lt: query.cursor } }),
                ...(query.unreadOnly && { is_read: false }),
                ...(query.tag && { notifications: { is: { tag: query.tag } } }),
            },
            orderBy: { noti_id: 'desc' },
            take: limit + 1,
            include: { notifications: true },
        });

        const items = rows.slice(0, limit);
        return {
            items: items.map((row) => this.toView(row)),
            nextCursor: rows.length > limit ? items[items.length - 1].noti_id : null,
        };
    }

    async unreadCount({ userId }: UnreadCountMsg): Promise<{ unreadCount: number }> {
        this.assertUserId(userId);
        const unreadCount = await this.prisma.noti_users.count({
            where: { receiver_id: userId, is_read: false },
        });
        return { unreadCount };
    }

    async markRead({ id, userId }: MarkReadMsg): Promise<MarkReadResult> {
        this.assertUserId(userId);
        if (!Number.isSafeInteger(id) || id < 1) {
            throw new BadRequestException('Invalid notification id');
        }

        return this.prisma.$transaction(async (transaction) => {
            const result = await transaction.noti_users.updateMany({
                where: { noti_id: id, receiver_id: userId, is_read: false },
                data: { is_read: true, read_at: new Date() },
            });

            if (result.count === 0) {
                const exists = await transaction.noti_users.findUnique({
                    where: { noti_id_receiver_id: { noti_id: id, receiver_id: userId } },
                    select: { noti_id: true },
                });
                if (!exists) throw new NotFoundException('Notification not found');
            }

            const unreadCount = await transaction.noti_users.count({
                where: { receiver_id: userId, is_read: false },
            });
            return { updated: result.count, unreadCount };
        });
    }

    async markAllRead({ userId, tag }: MarkAllReadMsg): Promise<MarkReadResult> {
        this.assertUserId(userId);
        if (tag !== undefined && !Object.values(NotificationTag).includes(tag)) {
            throw new BadRequestException('Invalid notification tag');
        }

        return this.prisma.$transaction(async (transaction) => {
            const matchingIds = tag === undefined
                ? undefined
                : (await transaction.notifications.findMany({
                    where: { tag },
                    select: { id: true },
                })).map(({ id }) => id);

            const result = matchingIds?.length === 0
                ? { count: 0 }
                : await transaction.noti_users.updateMany({
                    where: {
                        receiver_id: userId,
                        is_read: false,
                        ...(matchingIds && { noti_id: { in: matchingIds } }),
                    },
                    data: { is_read: true, read_at: new Date() },
                });

            const unreadCount = await transaction.noti_users.count({
                where: { receiver_id: userId, is_read: false },
            });
            return { updated: result.count, unreadCount };
        });
    }

    async findSince({ userId, afterId, limit }: FindSinceMsg): Promise<NotificationView[]> {
        this.assertUserId(userId);
        if (!Number.isSafeInteger(afterId) || afterId < 0) {
            throw new BadRequestException('Invalid notification cursor');
        }
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 200) {
            throw new BadRequestException('Invalid notification replay limit');
        }

        const rows = await this.prisma.noti_users.findMany({
            where: { receiver_id: userId, noti_id: { gt: afterId } },
            orderBy: { noti_id: 'asc' },
            take: limit,
            include: { notifications: true },
        });
        return rows.map((row) => this.toView(row));
    }

    private assertUserId(userId: number): void {
        if (!Number.isSafeInteger(userId) || userId < 1) {
            throw new BadRequestException('Invalid user id');
        }
    }

    private assertListQuery(query: ListNotificationsQueryDto): void {
        if (!query || typeof query !== 'object') {
            throw new BadRequestException('Invalid notification query');
        }
        const limit = query.limit ?? 20;
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
            throw new BadRequestException('Invalid notification page size');
        }
        if (query.cursor !== undefined && (!Number.isSafeInteger(query.cursor) || query.cursor < 1)) {
            throw new BadRequestException('Invalid notification cursor');
        }
        if (query.unreadOnly !== undefined && typeof query.unreadOnly !== 'boolean') {
            throw new BadRequestException('Invalid unreadOnly filter');
        }
        if (query.tag !== undefined && !Object.values(NotificationTag).includes(query.tag)) {
            throw new BadRequestException('Invalid notification tag');
        }
    }

    private toView(row: NotificationUserRow): NotificationView {
        const notification = row.notifications;
        return {
            id: notification.id,
            title: notification.title,
            tag: notification.tag,
            content: notification.content,
            eventType: notification.event_type,
            refType: notification.ref_type,
            refId: notification.ref_id,
            creatorId: notification.creator_id,
            createdAt: notification.created_at?.toISOString() ?? null,
            isRead: row.is_read,
            readAt: row.read_at?.toISOString() ?? null,
        };
    }
}
