import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { BUS_CLIENT, sendRpcRequest, TASK_CMD, TICKET_CMD } from '@app/shared';
import type { TaskStatsMsg, TaskStatsSource } from '@app/shared';

@Injectable()
export class MaintenanceClient {
    private readonly timeoutMs: number;

    constructor(
        @Inject(BUS_CLIENT) private readonly client: ClientProxy,
        config: ConfigService,
    ) {
        this.timeoutMs = Number(config.get('RPC_TIMEOUT_MS', 10000));
    }

    async taskStats(msg: TaskStatsMsg): Promise<TaskStatsSource> {
        return sendRpcRequest<TaskStatsSource, TaskStatsMsg>(
            this.client, 
            TASK_CMD.STATS,
            msg,
            this.timeoutMs
        );
    }


}
