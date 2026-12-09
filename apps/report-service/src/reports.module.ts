import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { MessagingModule } from './messaging/messaging.module';

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			envFilePath: ['apps/report-service/.env', '.env'],
		}),
		MessagingModule,
	],
	controllers: [ReportsController],
	providers: [ReportsService],
})
export class ReportModule { }