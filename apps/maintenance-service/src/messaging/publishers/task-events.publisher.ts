import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, SERVICES, TASK_EVT,
    TaskView, 
    TaskEventPayload, TaskStageChangePayload,
    TaskStage,
    TaskAttachmentPayload,
} from '@app/shared';

@Injectable()
export class TaskEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(TaskEventsPublisher.name);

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

    created(t: TaskView, actor: JwtPayload) {
        this.publish<TaskEventPayload>(TASK_EVT.CREATED, {
            taskId: t.id,
            creatorId: t.creatorId,
            stage: t.stage
        }, actor);
    }

    updated(t: TaskView, changedFields: string[], actor: JwtPayload) {
        this.publish<TaskEventPayload>(TASK_EVT.UPDATED, {
            taskId: t.id,
            creatorId: t.creatorId,
            stage: t.stage,
            changedFields
        }, actor);
    }

    deleted(t: TaskView, actor: JwtPayload) {
        this.publish<TaskEventPayload>(TASK_EVT.DELETED, {
            taskId: t.id,
            creatorId: t.creatorId,
            stage: t.stage
        }, actor);
    }

    stageChanged(t: TaskView, oldStage: TaskStage, actor: JwtPayload) {
        this.publish<TaskStageChangePayload>(TASK_EVT.STAGE_CHANGED, {
            taskId: t.id,
            creatorId: t.creatorId,
            oldStage,
            newStage: t.stage
        }, actor);
    }

    ticketAttached(t: TaskView, ticketId: number, actor: JwtPayload) {
        this.publish<TaskAttachmentPayload>(TASK_EVT.TICKET_ATTACHED, {
            taskId: t.id,
            creatorId: t.creatorId,
            ticketId: ticketId,
            deviceId: t.deviceId,
            type: 'ticket'
        }, actor);
    }
    
    deviceAttached(t: TaskView, deviceId: number, actor: JwtPayload) {
        this.publish<TaskAttachmentPayload>(TASK_EVT.DEVICE_ATTACHED, {
            taskId: t.id, 
            creatorId: t.creatorId,
            deviceId: deviceId,
            type: 'device'
        }, actor);
    }
    
}