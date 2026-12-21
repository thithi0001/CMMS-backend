import { Module } from "@nestjs/common";
import { CategoriesModule } from "../categories/categories.module";
import { DevicesService } from "./devices.service";
import { DevicesController } from "./devices.controller";
import { CalculateDeviceRemainValueJob } from "./calculate-device-remain-value.job";

@Module({
    imports: [CategoriesModule],
    controllers: [DevicesController],
    providers: [
        DevicesService, 
        CalculateDeviceRemainValueJob,
    ],
    exports: [DevicesService],
}) export class DevicesModule {}