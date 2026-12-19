import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { BUS_CLIENT, DEVICE_CMD, sendRpcRequest } from '@app/shared';
import type { DateRangeQueryDto, DeviceStatsSource } from '@app/shared';

@Injectable()
export class DevicesClient {
    private readonly timeoutMs: number;

    constructor(
        @Inject(BUS_CLIENT) private readonly client: ClientProxy,
        config: ConfigService,
    ) {
        this.timeoutMs = Number(config.get('RPC_TIMEOUT_MS', 10000));
    }

    async deviceStats(query: DateRangeQueryDto): Promise<DeviceStatsSource> {
        return sendRpcRequest<DeviceStatsSource, DateRangeQueryDto>(
            this.client,
            DEVICE_CMD.STATS,
            query,
            this.timeoutMs,
        );
    }
}