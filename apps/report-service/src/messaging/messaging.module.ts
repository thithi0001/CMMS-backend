import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule } from '@nestjs/microservices';
import { BUS_CLIENT, busClientOptions } from '@app/shared';
import { UsersClient } from './clients/user.client';
import { DevicesClient } from './clients/device.clients';

@Global()
@Module({
    imports: [
        ClientsModule.registerAsync([{
            name: BUS_CLIENT,
            inject: [ConfigService],
            useFactory: (config: ConfigService) => 
                busClientOptions(config.getOrThrow<string>('RABBITMQ_URL')),
        }]),
    ],
    providers: [
        UsersClient,
        DevicesClient,
    ],
    exports: [
        UsersClient,
        DevicesClient,
    ],
}) export class MessagingModule {}