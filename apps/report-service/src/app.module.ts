import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MessagingModule } from './messaging/messaging.module';
import { ReportsModule } from './modules/reports.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: ['apps/report-service/.env', '.env'],
        }),
        MessagingModule,
        ReportsModule,
    ],
}) export class AppModule {}