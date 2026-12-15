import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { BUS_CLIENT, sendRpcRequest, EMPLOYEE_CMD, USER_CMD } from '@app/shared';
import type { EmployeeView, FindUserByIdMsg, UserView } from '@app/shared';

@Injectable()
export class UserEmployeesClient {
    private readonly timeoutMs: number;

    constructor(
        @Inject(BUS_CLIENT) private readonly client: ClientProxy,
        config: ConfigService,
    ) {
        this.timeoutMs = Number(config.get('RPC_TIMEOUT_MS', 10000));
    }

    async findById(id: number): Promise<EmployeeView> {
        return sendRpcRequest<EmployeeView, number>(
            this.client,
            EMPLOYEE_CMD.FIND_BY_ID,
            id,
            this.timeoutMs,
        );
    }
}
