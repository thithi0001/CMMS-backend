import { Module } from '@nestjs/common';
import { BusModule } from '../../bus/bus.module';
import { NotificationEventsConsumer } from './notification-events.consumer';
import { NotificationsController } from './notifications.controller';
import { NotificationStreamService } from './notification-stream.service';

@Module({
    imports: [BusModule],
    controllers: [NotificationsController, NotificationEventsConsumer],
    providers: [NotificationStreamService],
})
export class NotificationsModule {}
