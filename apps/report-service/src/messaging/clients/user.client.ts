import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { BUS_CLIENT, sendRpcRequest, USER_CMD } from '@app/shared';
import type { UserStatsSource } from '@app/shared';

@Injectable()
export class UsersClient {
    private readonly timeoutMs: number;

    constructor(
        @Inject(BUS_CLIENT) private readonly client: ClientProxy,
        config: ConfigService,
    ) {
        this.timeoutMs = Number(config.get('RPC_TIMEOUT_MS', 10000));
    }

    async userStatsSource(): Promise<UserStatsSource> {
        return sendRpcRequest<UserStatsSource, Record<string, never>>(
            this.client, 
            USER_CMD.STATS,
            {},
            this.timeoutMs
        );
    }
}
