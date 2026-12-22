import {
    Body, Controller, Get, Header, Param, ParseIntPipe, Patch, Query, Req, Sse,
    UnauthorizedException,
} from '@nestjs/common';
import type { MessageEvent } from '@nestjs/common';
import type { Request } from 'express';
import {
    ListNotificationsQueryDto,
    MarkAllReadDto,
    NOTIFICATION_CMD,
} from '@app/shared';
import type {
    CursorPage,
    FindMyNotificationsMsg,
    JwtPayload,
    MarkAllReadMsg,
    MarkReadMsg,
    MarkReadResult,
    NotificationView,
    UnreadCountMsg,
} from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RawResponse } from '../../common/decorators/raw-response.decorator';
import { NotificationStreamService } from './notification-stream.service';
import { SkipThrottle } from '@nestjs/throttler';

@Controller('notifications')
export class NotificationsController {
    constructor(
        private readonly bus: BusService,
        private readonly stream: NotificationStreamService,
    ) {}

    @Sse('stream')
    @SkipThrottle()
    @RawResponse()
    @Header('Cache-Control', 'no-cache, no-transform')
    @Header('X-Accel-Buffering', 'no')
    streamNotifications(
        @CurrentUser() user: JwtPayload,
        @Req() request: Request,
    ): ReturnType<NotificationStreamService['connect']> {
        if (typeof user.exp !== 'number' || !Number.isSafeInteger(user.exp) || user.exp * 1000 <= Date.now()) {
            throw new UnauthorizedException('Access token must have a valid expiration');
        }

        return this.stream.connect(
            user.sub,
            user.exp,
            request.header('Last-Event-ID'),
        );
    }

    @Get()
    findMine(
        @Query() query: ListNotificationsQueryDto,
        @CurrentUser() user: JwtPayload,
    ): Promise<CursorPage<NotificationView>> {
        const message: FindMyNotificationsMsg = { userId: user.sub, query };
        return this.bus.send<CursorPage<NotificationView>, FindMyNotificationsMsg>(
            NOTIFICATION_CMD.FIND_MINE,
            message,
        );
    }

    @Get('unread-count')
    unreadCount(
        @CurrentUser() user: JwtPayload,
    ): Promise<{ unreadCount: number }> {
        const message: UnreadCountMsg = { userId: user.sub };
        return this.bus.send<{ unreadCount: number }, UnreadCountMsg>(
            NOTIFICATION_CMD.UNREAD_COUNT,
            message,
        );
    }

    @Patch('read-all')
    markAllRead(
        @CurrentUser() user: JwtPayload,
        @Body() dto: MarkAllReadDto = new MarkAllReadDto(),
    ): Promise<MarkReadResult> {
        const message: MarkAllReadMsg = { userId: user.sub, tag: dto.tag };
        return this.bus.send<MarkReadResult, MarkAllReadMsg>(
            NOTIFICATION_CMD.MARK_ALL_READ,
            message,
        );
    }

    @Patch(':id/read')
    markRead(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() user: JwtPayload,
    ): Promise<MarkReadResult> {
        const message: MarkReadMsg = { id, userId: user.sub };
        return this.bus.send<MarkReadResult, MarkReadMsg>(
            NOTIFICATION_CMD.MARK_READ,
            message,
        );
    }
}
