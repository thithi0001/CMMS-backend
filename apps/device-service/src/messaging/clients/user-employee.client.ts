import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { BUS_CLIENT, sendRpcRequest, EMPLOYEE_CMD } from '@app/shared';
import type { UserView, EmployeeView } from '@app/shared';

@Injectable()
export class UserEmployeesClient {
    private readonly timeoutMs: number;

    constructor(
        @Inject(BUS_CLIENT) private readonly client: ClientProxy,
        config: ConfigService,
    ) {
        this.timeoutMs = Number(config.get('RPC_TIMEOUT_MS', 10000));
    }

    async findById(id: number): Promise<{
        user: UserView,
        employee: EmployeeView,
    }> {
        return sendRpcRequest<{
            user: UserView,
            employee: EmployeeView,
        }, number>(
            this.client,
            EMPLOYEE_CMD.FIND_BY_ID,
            id,
            this.timeoutMs,
        );
    }
}
