import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule } from '@nestjs/microservices';
import { BUS_CLIENT, busClientOptions } from '@app/shared';
import { NotificationEventsPublisher } from '../../messaging/notification-events.publisher';
import { NotificationDispatcherService } from './notification-dispatcher.service';

@Module({
    imports: [
        ClientsModule.registerAsync([{
            name: BUS_CLIENT,
            inject: [ConfigService],
            useFactory: (config: ConfigService) =>
                busClientOptions(config.getOrThrow<string>('RABBITMQ_URL')),
        }]),
    ],
    providers: [NotificationDispatcherService, NotificationEventsPublisher],
    exports: [NotificationDispatcherService, NotificationEventsPublisher],
})
export class NotificationsModule {}
