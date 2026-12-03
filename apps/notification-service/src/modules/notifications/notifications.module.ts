import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule } from '@nestjs/microservices';
import { BUS_CLIENT, busClientOptions } from '@app/shared';
import { NotificationEventsPublisher } from '../../messaging/notification-events.publisher';
import { NotificationsController } from './notifications.controller';
import { NotificationDispatcherService } from './notification-dispatcher.service';
import { NotificationsService } from './notifications.service';

@Module({
    imports: [
        ClientsModule.registerAsync([{
            name: BUS_CLIENT,
            inject: [ConfigService],
            useFactory: (config: ConfigService) =>
                busClientOptions(config.getOrThrow<string>('RABBITMQ_URL')),
        }]),
    ],
    controllers: [NotificationsController],
    providers: [
        NotificationDispatcherService, 
        NotificationEventsPublisher, 
        NotificationsService
    ],
    exports: [
        NotificationDispatcherService, 
        NotificationEventsPublisher, 
        NotificationsService
    ],
})
export class NotificationsModule {}
