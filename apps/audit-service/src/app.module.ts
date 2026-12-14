import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { MessagingModule } from './messaging/messaging.module';
import { AuditsModule } from './modules/audits.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: ['apps/audit-service/.env', '.env'],
        }),
        PrismaModule,
        MessagingModule,
        AuditsModule,
    ],
}) export class AppModule {}