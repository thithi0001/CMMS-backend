import { Module } from '@nestjs/common';
import { DevicesModule } from '../devices/devices.module';
import { RetrieveDevicesService } from './retrieve-devices.service';
import { RetrieveDevicesController } from './retrieve-devices.controller';

@Module({
    imports: [DevicesModule],
    controllers: [RetrieveDevicesController],
    providers: [RetrieveDevicesService],
    exports: [RetrieveDevicesService],
})
export class RetrieveDevicesModule {}
