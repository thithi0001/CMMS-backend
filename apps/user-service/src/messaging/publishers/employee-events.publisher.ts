import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, SERVICES, EMPLOYEE_EVT,
    EmployeeView, EmployeeEventPayload, 
} from '@app/shared';

@Injectable()
export class EmployeeEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(EmployeeEventsPublisher.name);

    constructor(
        @Inject(BUS_CLIENT) 
        private readonly bus: ClientProxy
    ) {}

    async onApplicationBootstrap() {
        await this.bus.connect();
    }

    private publish<T>(type: string, data: T, actor?: JwtPayload) {
        const event = buildEvent({ 
            type, source: SERVICES.USER, data, actor 
        });

        this.bus.emit(type, event).subscribe({
            error: (err) => this.logger.error(`Fail to publish ${type}: ${err?.message ?? err}`),
        });
    }

    created(e: EmployeeView, actor: JwtPayload) {
        this.publish<EmployeeEventPayload>(EMPLOYEE_EVT.CREATED, {
            employeeId: e.id,
            userId: e.user.id,
            username: e.user.username,
            fullName: e.user.fullName,
            roleCode: e.user.roleCode,
            department: e.department.name,
            position: e.position,
            startDate: e.startDate,
            endDate: e.endDate,
        }, actor);
    }
    
    ended(e: EmployeeView, actor: JwtPayload) {
        this.publish<EmployeeEventPayload>(EMPLOYEE_EVT.ENDED, {
            employeeId: e.id,
            userId: e.user.id,
            username: e.user.username,
            fullName: e.user.fullName,
            roleCode: e.user.roleCode,
            department: e.department.name,
            position: e.position,
            startDate: e.startDate,
            endDate: e.endDate,
        }, actor);
    }
}