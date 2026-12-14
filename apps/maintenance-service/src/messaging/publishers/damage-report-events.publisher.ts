import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, SERVICES, DAMAGE_REPORT_EVT,
    DamageReportView, DamageReportEventPayload,
} from '@app/shared';

@Injectable()
export class DamageReportEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(DamageReportEventsPublisher.name);

    constructor(
        @Inject(BUS_CLIENT) 
        private readonly bus: ClientProxy
    ) {}

    async onApplicationBootstrap() {
        await this.bus.connect();
    }
    
    private publish<T>(type: string, data: T, actor?: JwtPayload) {
        const event = buildEvent({ 
            type, source: SERVICES.MAINTENANCE, data, actor 
        });
        
        this.bus.emit(type, event).subscribe({
            error: (err) => this.logger.error(`Fail to publish ${type}: ${err?.message ?? err}`),
        });
    }

    created(a: DamageReportView, actor: JwtPayload) {
        this.publish<DamageReportEventPayload>(DAMAGE_REPORT_EVT.CREATED, {
            reportId: a.id,
            creatorId: a.creatorId,
            taskId: a.taskId
        }, actor);
    }

    updated(a: DamageReportView, changedFields: string[], actor: JwtPayload) {
        this.publish<DamageReportEventPayload>(DAMAGE_REPORT_EVT.UPDATED, {
            reportId: a.id,
            creatorId: a.creatorId,
            taskId: a.taskId,
            changedFields
        }, actor);
    }
    
    confirmed(a: DamageReportView, actor: JwtPayload) {
        this.publish<DamageReportEventPayload>(DAMAGE_REPORT_EVT.CONFIRMED, {
            reportId: a.id,
            creatorId: a.creatorId,
            taskId: a.taskId
        }, actor);
    }
    
    deleted(a: DamageReportView, actor: JwtPayload) {
        this.publish<DamageReportEventPayload>(DAMAGE_REPORT_EVT.DELETED, {
            reportId: a.id,
            creatorId: a.creatorId,
            taskId: a.taskId
        }, actor);
    }
    
}