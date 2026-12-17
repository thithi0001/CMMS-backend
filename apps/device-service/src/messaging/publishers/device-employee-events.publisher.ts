import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, DeviceEmployeePayload, DeviceEmployeeView,
    DEVICE_EMPLOYEE_EVT, SERVICES,
    DeviceState,
} from '@app/shared';

@Injectable()
export class DeviceEmployeeEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(DeviceEmployeeEventsPublisher.name);

    constructor(
        @Inject(BUS_CLIENT)
        private readonly bus: ClientProxy
    ) {}

    async onApplicationBootstrap() {
        await this.bus.connect();
    }

    private publish<T>(type: string, data: T, actor?: JwtPayload) {
        const event = buildEvent({
            type, source: SERVICES.DEVICE, data, actor
        });

        this.bus.emit(type, event).subscribe({
            error: (err) => this.logger.error(`Fail to publish ${type}: ${err?.message ?? err}`),
        });
    }

    created(employeeDevice: DeviceEmployeeView, actor: JwtPayload) {
        this.publish<DeviceEmployeePayload>(DEVICE_EMPLOYEE_EVT.CREATED, {
            id: employeeDevice.id,
            deviceId: employeeDevice.device.id,
            deviceCode: employeeDevice.device.code,
            employeeId: employeeDevice.employeeId,
            approverId: employeeDevice.approverId
        }, actor);
    }

    returned(employeeDevice: DeviceEmployeeView, newState: DeviceState, actor: JwtPayload) {
        this.publish<DeviceEmployeePayload>(DEVICE_EMPLOYEE_EVT.RETURNED, {
            id: employeeDevice.id,
            deviceId: employeeDevice.device.id,
            deviceCode: employeeDevice.device.code,
            employeeId: employeeDevice.employeeId,
            approverId: employeeDevice.approverId,
            newState
        }, actor);
    }
}
