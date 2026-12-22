import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { BusModule } from './bus/bus.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { DevicesModule } from './modules/devices/devices.module';
import { MaintenanceModule } from './modules/maintenance/maintenance.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { AiAssistantModule } from './modules/ai-assistant/ai-assistant.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AuditsModule } from './modules/audit/audits.module';
import { ReportsModule } from './modules/reports/reports.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppThrottlerGuard } from './common/rate-limit/app-throttler.guard';
import { RATE_LIMITS } from './common/rate-limit/rate-limit.constants';

@Module({
    imports: [
        ThrottlerModule.forRoot([RATE_LIMITS.default]),
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: ['apps/api-gateway/.env', '.env'],
        }),
        JwtModule.registerAsync({
            global: true,
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                secret: config.getOrThrow<string>('JWT_SECRET'),
            }),
        }),
        BusModule,
        AuthModule,
        UsersModule,
        DevicesModule,
        MaintenanceModule,
        InventoryModule,
        AiAssistantModule,
        NotificationsModule,
        AuditsModule,
        ReportsModule,
    ],
    providers: [
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
        { provide: APP_GUARD, useClass: AppThrottlerGuard },
    ],
})
export class AppModule { }
