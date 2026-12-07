import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ReportServiceController } from './report-service.controller';
import { ReportServiceService } from './report-service.service';
import { MessagingModule } from './messaging/messaging.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['apps/report-service/.env', '.env'],
    }),
    MessagingModule,
  ],
  controllers: [ReportServiceController],
  providers: [ReportServiceService],
})
export class ReportServiceModule {}