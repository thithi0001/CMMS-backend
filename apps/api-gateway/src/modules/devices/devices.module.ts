import { Module } from '@nestjs/common';
import { AssignDevicesController } from './assign-devices.controller';
import { CategoriesController } from './categories.controller';
import { DeviceEmployeesController } from './device-employees.controller';
import { DisposeDevicesController } from './dispose-devices.controller';
import { DevicesController } from './devices.controller';
import { HandoverDevicesController } from './handover-devices.controller';
import { RetrieveDevicesController } from './retrieve-devices.controller';
import { DeviceSourcesController } from './sources.controller';

@Module({ 
    controllers: [
        AssignDevicesController,
        CategoriesController,
        DeviceEmployeesController,
        DisposeDevicesController,
        DeviceSourcesController,
        HandoverDevicesController,
        RetrieveDevicesController,
        DevicesController,
    ] 
})
export class DevicesModule {}
