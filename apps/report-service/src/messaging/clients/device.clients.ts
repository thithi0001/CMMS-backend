import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { BUS_CLIENT, DEVICE_CMD, sendRpcRequest } from '@app/shared';
import type { DeviceStatsMsg, DeviceStatsSource } from '@app/shared';

@Injectable()
export class DevicesClient {
    private readonly timeoutMs: number;

    constructor(
        @Inject(BUS_CLIENT) private readonly client: ClientProxy,
        config: ConfigService,
    ) {
        this.timeoutMs = Number(config.get('RPC_TIMEOUT_MS', 10000));
    }

    async deviceStats(msg: DeviceStatsMsg): Promise<DeviceStatsSource> {
        return sendRpcRequest<DeviceStatsSource, DeviceStatsMsg>(
            this.client,
            DEVICE_CMD.STATS,
            msg,
            this.timeoutMs,
        );
    }
}