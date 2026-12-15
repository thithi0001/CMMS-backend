import { Global, Module } from '@nestjs/common';
import { UserEventsConsumer } from './consumers/users/user-events.consumer';
import { AuditsModule } from '../modules/audits.module';

@Global()
@Module({
    imports: [AuditsModule],
    controllers: [UserEventsConsumer],
}) export class MessagingModule {}