import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { BUS_CLIENT, sendRpcRequest } from '@app/shared';

@Injectable()
export class BusService {
    private readonly defaultTimeoutMs: number;

    constructor(
        @Inject(BUS_CLIENT) private readonly client: ClientProxy,
        config: ConfigService,
    ) {
        this.defaultTimeoutMs = Number(config.get('CONTEXT_RPC_TIMEOUT_MS', 5000));
    }

    send<TResult, TInput = unknown>(
        pattern: string,
        data: TInput,
        timeoutMs = this.defaultTimeoutMs,
    ): Promise<TResult> {
        return sendRpcRequest<TResult, TInput>(
            this.client,
            pattern,
            data,
            timeoutMs);
    }
}
