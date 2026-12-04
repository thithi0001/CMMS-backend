import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { BUS_CLIENT, sendRpcRequest, DEVICE_EMPLOYEE_CMD, DEVICE_CMD } from '@app/shared';
import type { DeviceEmployeeView, DeviceView } from '@app/shared';

@Injectable()
export class DevicesClient {
    private readonly timeoutMs: number;

    constructor(
        @Inject(BUS_CLIENT) private readonly client: ClientProxy,
        config: ConfigService,
    ) {
        this.timeoutMs = Number(config.get('RPC_TIMEOUT_MS', 10000));
    }

    async findDeviceById(id: number): Promise<DeviceView> {
        return sendRpcRequest<DeviceView, number>(
            this.client,
            DEVICE_CMD.FIND_BY_ID,
            id,
            this.timeoutMs,
        );
    }
}
