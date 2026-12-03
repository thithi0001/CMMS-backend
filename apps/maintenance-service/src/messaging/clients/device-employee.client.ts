import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { BUS_CLIENT, sendRpcRequest, DEVICE_EMPLOYEE_CMD } from '@app/shared';
import type { DeviceEmployeeView } from '@app/shared';

@Injectable()
export class DeviceEmployeeClient {
    private readonly timeoutMs: number;

    constructor(
        @Inject(BUS_CLIENT) private readonly client: ClientProxy,
        config: ConfigService,
    ) {
        this.timeoutMs = Number(config.get('RPC_TIMEOUT_MS', 10000));
    }

    // async (): Promise<any> {
    //     return sendRpcRequest<DeviceEmployeeView, number>(
    //         this.client,
    //         DEVICE_EMPLOYEE_CMD.,
    //         ,
    //         this.timeoutMs,
    //     );
    // }
}
