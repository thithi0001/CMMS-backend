import { Global, Module } from '@nestjs/common';
import { NotificationsModule } from '../modules/notifications/notifications.module';
import { UserEventsConsumer } from './consumers/user-events.consumer';

@Global()
@Module({
    imports: [NotificationsModule],
    controllers: [UserEventsConsumer],
}) export class MessagingModule {}