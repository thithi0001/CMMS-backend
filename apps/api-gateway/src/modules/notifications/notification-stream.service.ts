import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import type { MessageEvent } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
    FindSinceMsg,
    NOTIFICATION_CMD,
    NotificationSentPayload,
    NotificationView,
    UnreadCountMsg,
} from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { interval, Observable, Subject, Subscription, Subscriber, timer } from 'rxjs';

interface StreamSubscriber {
    connectedAt: number;
    events: Subject<MessageEvent>;
}

@Injectable()
export class NotificationStreamService implements OnModuleDestroy {
    private readonly logger = new Logger(NotificationStreamService.name);
    private readonly subscribers = new Map<number, Set<StreamSubscriber>>();
    private readonly heartbeatMs: number;
    private readonly maxConnectionsPerUser: number;
    private readonly replayLimit: number;

    constructor(
        private readonly bus: BusService,
        config: ConfigService,
    ) {
        this.heartbeatMs = this.readPositiveInt(config, 'SSE_HEARTBEAT_MS', 25000);
        this.maxConnectionsPerUser = this.readPositiveInt(config, 'SSE_MAX_CONNECTIONS_PER_USER', 5);
        this.replayLimit = this.readPositiveInt(config, 'SSE_REPLAY_LIMIT', 100, 199);
    }

    connect(
        userId: number,
        expiresAt: number,
        lastEventIdHeader?: string,
    ): Observable<MessageEvent> {
        return new Observable<MessageEvent>((observer) => {
            const subscriber = this.register(userId);
            const lastEventId = this.parseLastEventId(lastEventIdHeader);
            let initializing = true;
            let lastSentId = lastEventId ?? 0;
            let retrySent = false;
            const buffered: MessageEvent[] = [];

            const send = (event: MessageEvent) => {
                if (observer.closed) return;
                observer.next(retrySent ? event : { ...event, retry: 5000 });
                retrySent = true;
            };

            const emitIfNew = (event: MessageEvent) => {
                if (observer.closed) return;
                const eventId = typeof event.id === 'string' ? Number(event.id) : undefined;
                if (eventId !== undefined && Number.isSafeInteger(eventId)) {
                    if (eventId <= lastSentId) return;
                    lastSentId = eventId;
                }
                send(event);
            };

            const eventSubscription = subscriber.events.subscribe({
                next: (event) => {
                    if (initializing) buffered.push(event);
                    else emitIfNew(event);
                },
                complete: () => observer.complete(),
            });
            const heartbeatSubscription: Subscription = interval(this.heartbeatMs).subscribe(() => {
                send({ type: 'ping', data: '' });
            });
            const expirySubscription = timer(Math.max(0, expiresAt * 1000 - Date.now())).subscribe(() => {
                if (observer.closed) return;
                send({ type: 'reauth', data: {} });
                observer.complete();
            });

            void this.initializeStream(
                userId,
                lastEventId,
                observer,
                send,
                emitIfNew,
                buffered,
                () => { initializing = false; },
            );

            return () => {
                eventSubscription.unsubscribe();
                heartbeatSubscription.unsubscribe();
                expirySubscription.unsubscribe();
                this.unregister(userId, subscriber);
            };
        });
    }

    publish(payload: NotificationSentPayload): void {
        const event: MessageEvent = {
            type: 'notification',
            id: String(payload.notification.id),
            data: {
                ...payload.notification,
                isRead: false,
                readAt: null,
            },
        };

        for (const userId of new Set(payload.receiverIds)) {
            for (const subscriber of this.subscribers.get(userId) ?? []) {
                subscriber.events.next(event);
            }
        }
    }

    onModuleDestroy(): void {
        for (const userSubscribers of this.subscribers.values()) {
            for (const subscriber of userSubscribers) subscriber.events.complete();
        }
        this.subscribers.clear();
    }

    private async initializeStream(
        userId: number,
        lastEventId: number | null,
        observer: Subscriber<MessageEvent>,
        send: (event: MessageEvent) => void,
        emitIfNew: (event: MessageEvent) => void,
        buffered: MessageEvent[],
        finishInitialization: () => void,
    ): Promise<void> {
        try {
            if (lastEventId !== null) {
                const message: FindSinceMsg = {
                    userId,
                    afterId: lastEventId,
                    limit: this.replayLimit + 1,
                };
                const missed = await this.bus.send<NotificationView[], FindSinceMsg>(
                    NOTIFICATION_CMD.FIND_SINCE,
                    message,
                );

                if (missed.length > this.replayLimit) {
                    send({ type: 'resync', data: {} });
                } else {
                    for (const notification of missed) {
                        emitIfNew(this.toMessageEvent(notification));
                    }
                }
            }

            let readyData: { unreadCount: number } | Record<string, never> = {};
            try {
                const message: UnreadCountMsg = { userId };
                const result = await this.bus.send<{ unreadCount: number }, UnreadCountMsg>(
                    NOTIFICATION_CMD.UNREAD_COUNT,
                    message,
                );
                if (Number.isSafeInteger(result.unreadCount) && result.unreadCount >= 0) {
                    readyData = { unreadCount: result.unreadCount };
                }
            } catch (error) {
                this.logger.warn(`Could not load unread count for user ${userId}: ${this.errorMessage(error)}`);
            }

            if (observer.closed) return;
            send({ type: 'ready', data: readyData });
            finishInitialization();
            for (const event of buffered) emitIfNew(event);
        } catch (error) {
            this.logger.error(
                `Failed to initialize notification stream for user ${userId}: ${this.errorMessage(error)}`,
            );
            observer.complete();
        }
    }

    private toMessageEvent(notification: NotificationView): MessageEvent {
        return {
            type: 'notification',
            id: String(notification.id),
            data: notification,
        };
    }

    private register(userId: number): StreamSubscriber {
        let userSubscribers = this.subscribers.get(userId);
        if (!userSubscribers) {
            userSubscribers = new Set<StreamSubscriber>();
            this.subscribers.set(userId, userSubscribers);
        }

        if (userSubscribers.size >= this.maxConnectionsPerUser) {
            const oldest = [...userSubscribers].sort((a, b) => a.connectedAt - b.connectedAt)[0];
            oldest.events.complete();
        }

        const subscriber: StreamSubscriber = {
            connectedAt: Date.now(),
            events: new Subject<MessageEvent>(),
        };
        userSubscribers.add(subscriber);
        this.subscribers.set(userId, userSubscribers);
        return subscriber;
    }

    private unregister(userId: number, subscriber: StreamSubscriber): void {
        const userSubscribers = this.subscribers.get(userId);
        if (!userSubscribers) return;
        userSubscribers.delete(subscriber);
        if (userSubscribers.size === 0) this.subscribers.delete(userId);
    }

    private parseLastEventId(value?: string): number | null {
        if (!value) return null;
        const parsed = Number(value);
        return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
    }

    private readPositiveInt(
        config: ConfigService,
        key: string,
        defaultValue: number,
        maximum = Number.MAX_SAFE_INTEGER,
    ): number {
        const configured = config.get<string>(key);
        if (configured === undefined || configured.trim() === '') return defaultValue;

        const value = Number(configured);
        if (!Number.isSafeInteger(value) || value < 1) {
            throw new Error(`${key} must be a positive integer`);
        }
        return Math.min(value, maximum);
    }

    private errorMessage(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }
}
