import {
    ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException
} from '@nestjs/common';
import { 
    AttachToTaskMsg,
    DeviceState,
    TaskStage,
} from '@app/shared';
import { TaskEventsPublisher } from '../../messaging/publishers/task-events.publisher';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { toTaskView } from '../views.mapper';
import { DevicesClient } from '../../messaging/clients/devices.client';

@Injectable()
export class TaskActionsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly events: TaskEventsPublisher,
        private readonly devices: DevicesClient,
    ) {}

    private readonly taskInclude = {
        task_ticket: { select: { ticket_id: true }},
        task_device: { select: { device_id: true, device_state: true }},
    } satisfies Prisma.tasksInclude;

    async attachTicket({ id, data, actor }: AttachToTaskMsg) {
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM tasks
                WHERE id = ${id}
                FOR UPDATE
            `;
            const task = await tx.tasks.findUnique({
                where: { id }, include: this.taskInclude,
            });
            if (!task) throw new NotFoundException('Task not found');
            if (actor.employeeId !== task.creator_id)
                throw new UnauthorizedException('Unauthorized to perform this action');
            // task đã có ticket hoặc device thì không được attach thêm 
            if (task.task_ticket || task.task_device)
                throw new ConflictException('Task already has an attachment');
            // chỉ được attach cho 1 task TODO hoặc CANCELLED
            if (task.stage !== TaskStage.TODO && task.stage !== TaskStage.CANCELLED)
                throw new ForbiddenException(`Forbid to attach to a ${task.stage} task`);

            const tickets = await tx.$queryRaw<{
                is_confirmed: boolean;
                is_resolved: boolean;
                device_id: number;
            }[]>`
                WITH locked_ticket AS MATERIALIZED (
                    SELECT device_id, is_confirmed, is_resolved
                    FROM tickets
                    WHERE id = ${data.attachmentId}
                    FOR UPDATE
                ),
                device_lock AS MATERIALIZED (
                    SELECT pg_advisory_xact_lock(1, device_id)
                    FROM locked_ticket
                )
                SELECT locked.device_id, locked.is_confirmed, locked.is_resolved
                FROM locked_ticket AS locked
                CROSS JOIN device_lock
            `;
            const ticket = tickets[0];
            if (!ticket) throw new NotFoundException('Ticket not found');
            // ticket chưa được confirmed thì không được attach
            if (!ticket.is_confirmed) throw new ConflictException('Ticket must be confirmed first');
            // ticket đã được resolved thì không được attach
            if (ticket.is_resolved) throw new ConflictException('Ticket has been resolved');
            
            const attachedTask = await tx.tasks.findFirst({
                where: {
                    OR: [
                        {
                            stage: { in: [TaskStage.TODO, TaskStage.CANCELLED] },
                            task_ticket: { ticket_id: data.attachmentId },
                        },
                        {
                            stage: { in: [TaskStage.TODO, TaskStage.IN_PROGRESS, TaskStage.DONE] },
                            OR: [
                                { task_device: { device_id: ticket.device_id } },
                                { task_ticket: { tickets: { device_id: ticket.device_id } } },
                            ],
                        },
                    ],
                },
                select: { id: true },
            });
            if (attachedTask)
                throw new ConflictException('Ticket or device has been attached to another task');

            await tx.task_ticket.create({
                data: { id, ticket_id: data.attachmentId },
            });
            await tx.task_device.create({
                data: { id, device_id: ticket.device_id, device_state: DeviceState.IN_USE },
            });
            
            return {
                ...task,
                task_ticket: { ticket_id: data.attachmentId },
                task_device: { device_id: ticket.device_id, device_state: DeviceState.IN_USE },
            };
        });

        const view = toTaskView(result);
        this.events.ticketAttached(view, data.attachmentId, actor);
        return view;
    }

    async attachDevice({ id, data, actor }: AttachToTaskMsg) {
        const device = await this.devices.findDeviceById(data.attachmentId);
        
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                WITH device_lock AS MATERIALIZED (
                    SELECT pg_advisory_xact_lock(1, ${data.attachmentId})
                )
                SELECT task.id
                FROM tasks AS task
                CROSS JOIN device_lock
                WHERE task.id = ${id}
                FOR UPDATE OF task
            `;
            const task = await tx.tasks.findUnique({
                where: { id }, include: this.taskInclude,
            });
            if (!task) throw new NotFoundException('Task not found');
            if (actor.employeeId !== task.creator_id)
                throw new UnauthorizedException('Unauthorized to perform this action');
            // task đã có device thì không được attach thêm 
            if (task.task_ticket || task.task_device)
                throw new ConflictException('Task already has an attachment');
            // chỉ được attach cho 1 task TODO hoặc CANCELLED
            if (task.stage !== TaskStage.TODO && task.stage !== TaskStage.CANCELLED)
                throw new ForbiddenException(`Forbid to attach to a ${task.stage} task`);
            
            const attachedTask = await tx.tasks.findFirst({
                where: {
                    stage: { in: [TaskStage.TODO, TaskStage.IN_PROGRESS, TaskStage.DONE] },
                    OR: [
                        { task_device: { device_id: data.attachmentId }},
                        { task_ticket: { tickets: { device_id: data.attachmentId }}},
                    ],
                },
                select: { id: true },
            });
            if (attachedTask)
                throw new ConflictException('Device has been attached to another task');

            await tx.task_device.create({
                data: { id, device_id: data.attachmentId },
            });
            
            return {
                ...task,
                task_device: { device_id: data.attachmentId, device_state: device.state },
            };
        });

        const view = toTaskView(result);
        this.events.deviceAttached(view, data.attachmentId, actor);
        return view;    
    }
}