import {
    BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException
} from '@nestjs/common';
import { 
    Role, Paginated, TaskView,
    CreateTaskMsg, UpdateTaskMsg, DeleteTaskMsg,
    ChangeTaskStageMsg, CancelTaskMsg, TaskActionMsg,
    FindTaskMsg,
    FindDeviceHistoryMsg,
    DeviceHistoryItem,
    myParseDate,
    TaskStage,
    ChangeDeviceStateMsg,
    DeviceState,
    TaskStatsMsg,
    TaskStatsSource,
} from '@app/shared';
import { TaskEventsPublisher } from '../../messaging/publishers/task-events.publisher';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
    toAcceptanceView,
    toDamageReportView,
    toTaskView,
    toTicketView,
} from '../views.mapper';
import { DevicesClient } from '../../messaging/clients/devices.client';

@Injectable()
export class TasksService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly events: TaskEventsPublisher,
        private readonly devices: DevicesClient,
    ) {}

    private readonly taskInclude = {
        task_ticket: { select: { ticket_id: true }},
        task_device: { select: { device_id: true, device_state: true }},
    } satisfies Prisma.tasksInclude;

    async create({ dto, actor }: CreateTaskMsg): Promise<TaskView> {
        const start = myParseDate(dto.scheduledStartAt, 'scheduledStartAt');
        const end = myParseDate(dto.scheduledEndAt, 'scheduledEndAt');
        if (start && end && start.getTime() >= end.getTime())
            throw new ConflictException('End must be later than Start');

        const task = await this.prisma.tasks.create({
            data: {
                creator_id: actor.employeeId,
                title: dto.title,
                tag: dto.tag,
                content: dto.content,
                scheduled_start_at: start,
                scheduled_end_at: end,
            },
            include: this.taskInclude,
        });
        const view = toTaskView(task);
        this.events.created(view, actor);
        return view;
    }
    
    async findById(id: number): Promise<TaskView> {
        const task = await this.prisma.tasks.findUnique({ 
            where: { id },
            include: this.taskInclude,
        });
        if (!task) throw new NotFoundException('Task not found');
        return toTaskView(task);
    }

    async findHistoryByDevice({ deviceId, limit = 5 }: FindDeviceHistoryMsg): Promise<DeviceHistoryItem[]> {
        const take = Math.min(Math.max(limit, 5), 10);
        const [tasks, standaloneTickets] = await Promise.all([
            this.prisma.tasks.findMany({
                where: { task_device: { device_id: deviceId } },
                take,
                orderBy: [
                    { actual_end_at: { sort: 'desc', nulls: 'last' } },
                    { actual_start_at: { sort: 'desc', nulls: 'last' } },
                    { created_at: 'desc' },
                    { id: 'desc' },
                ],
                include: {
                    ...this.taskInclude,
                    task_ticket: { include: { tickets: true } },
                    damage_reports: { orderBy: [{ created_at: 'desc' }, { id: 'desc' }] },
                    acceptance_reports: { orderBy: [{ created_at: 'desc' }, { id: 'desc' }] },
                },
            }),
            this.prisma.tickets.findMany({
                where: {
                    device_id: deviceId,
                    is_confirmed: true,
                    task_ticket: { none: {} },
                },
                take,
                orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
            }),
        ]);

        const history: DeviceHistoryItem[] = [
            ...tasks.map((task): DeviceHistoryItem => {
                const occurredAt =
                    task.actual_end_at ??
                    task.actual_start_at ??
                    task.created_at ??
                    task.updated_at ??
                    undefined;
                const linkedTicket = task.task_ticket?.tickets;
                return {
                    kind: 'task',
                    occurredAt: occurredAt?.toISOString(),
                    task: toTaskView(task),
                    ticket: linkedTicket?.is_confirmed ? toTicketView(linkedTicket) : undefined,
                    damageReports: task.damage_reports.map(toDamageReportView),
                    acceptanceReports: task.acceptance_reports.map(toAcceptanceView),
                };
            }),
            ...standaloneTickets.map((ticket): DeviceHistoryItem => ({
                kind: 'ticket',
                occurredAt: ticket.created_at?.toISOString(),
                ticket: toTicketView(ticket),
            })),
        ];

        return history
            .sort(
                (left, right) =>
                    new Date(right.occurredAt ?? 0).getTime() -
                    new Date(left.occurredAt ?? 0).getTime(),
            )
            .slice(0, take);
    }

    async findAll({ q, actor }: FindTaskMsg): Promise<Paginated<TaskView>> {
        const { page = 1, limit = 20, me = true } = q;
        const dateFilter = {
            ...(q.from !== undefined ? { gte: new Date(q.from) } : {}),
            ...(q.to !== undefined ? { lte: new Date(q.to) } : {}),
        };
        const canViewAll = (actor.roleCode === Role.ADMIN || actor.roleCode === Role.MANAGER);
        const userId = me || !canViewAll ? actor.employeeId : q.userId;
        const where: Prisma.tasksWhereInput = {
            ...(userId && {
                OR: [
                    { creator_id: userId }, // MANAGER
                    { assignees: { some: { assignee_id: userId }}}, // TECHNICIAN 
                    { task_ticket: { tickets: { creator_id: userId }}}, // EMPLOYEE 
                ],
            }),
            ...(q.deviceId && { task_device: { device_id: q.deviceId }}),
            ...(q.ticketId && { task_ticket: { ticket_id: q.ticketId }}),
            ...(q.search && { title: { contains: q.search, mode: 'insensitive' }}),
            ...(q.tag && { tag: q.tag }),
            ...(q.stage && { stage: q.stage }),
            ...(Object.keys(dateFilter).length > 0 ? { scheduled_start_at: dateFilter } : {}),
            // ...(Object.keys(dateFilter).length > 0 && {
            //     AND: [{ OR: [
            //         { scheduled_start_at: dateFilter },
            //         { actual_start_at: dateFilter },
            //     ]}],
            // }),
        };
        
        const [total, items] = await this.prisma.$transaction([
            this.prisma.tasks.count({ where }),
            this.prisma.tasks.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: [
                    { scheduled_start_at: 'asc' },
                    { created_at: 'asc' },
                    { id: 'asc' },
                ],
                // orderBy: { scheduled_start_at: 'asc' },
                include: this.taskInclude,
            }),
        ]);

        return {
            items: items.map(toTaskView),
            total, page, limit
        }
    }

    async isAssignedToTask(taskId: number, employeeId: number): Promise<boolean> {
        const assignees = await this.prisma.assignees.findMany({
            where: { task_id: taskId },
            select: { assignee_id: true },
        });
        const isAssignedToTask = assignees.some(
            assignee => assignee.assignee_id === employeeId
        );

        return isAssignedToTask;
    }

    async isRelatedToTask(taskId: number, employeeId: number): Promise<boolean> {
        const task = await this.prisma.tasks.findUnique({
            where: { id: taskId },
            select: {
                creator_id: true,
                task_ticket: { select: { tickets: { select: { creator_id: true }}}},
            },
        });
        if (!task) throw new NotFoundException('Task not found');

        return employeeId === task.creator_id 
            || employeeId === task.task_ticket?.tickets.creator_id;
    }

    async update({ id, data, actor }: UpdateTaskMsg): Promise<TaskView> {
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

            const start = !data.scheduledStartAt ? task.scheduled_start_at 
                : myParseDate(data.scheduledStartAt, 'scheduled start at');
            const end = !data.scheduledEndAt ? task.scheduled_end_at 
                : myParseDate(data.scheduledEndAt, 'scheduled end at');
            if (start && end && start.getTime() >= end.getTime())
                throw new ConflictException('End must be later than Start');
            if (task.stage !== TaskStage.TODO && task.stage !== TaskStage.CANCELLED) 
                throw new ForbiddenException('Forbid to update this task');

            const patch: Prisma.tasksUpdateInput = {
                title: data.title,
                tag: data.tag,
                content: data.content,
                scheduled_start_at: data.scheduledStartAt === undefined ? undefined : start,
                scheduled_end_at: data.scheduledEndAt === undefined ? undefined : end,
            };
            const changedFields = Object.entries(patch)
                .filter(([,v]) => v !== undefined)
                .map(([k]) => k);
            if (!changedFields.length) 
                return { task, changedFields };
            
            const updated = await tx.tasks.update({
                where: { id }, data: patch,
                include: this.taskInclude,
            });

            return { task: updated, changedFields };
        });

        const view = toTaskView(result.task);
        if (result.changedFields.length)
            this.events.updated(view, result.changedFields, actor);
        return view;
    }
    
    async delete({ id, actor }: DeleteTaskMsg): Promise<TaskView> {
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
            if (task.stage !== TaskStage.TODO && task.stage !== TaskStage.CANCELLED) 
                throw new ForbiddenException(`Forbid to delete a ${task.stage} task`);
            if (actor.employeeId !== task.creator_id)
                throw new UnauthorizedException('Unauthorized to perform this action');
                
            // bỏ qua việc các đề xuất điều chỉnh có được duyệt hay không
            await tx.task_proposals.deleteMany({ where: { task_id: id }});
            // bỏ qua việc phân công trước đó 
            await tx.assignees.deleteMany({ where: { task_id: id }});
            // bỏ liên kết với ticket 
            await tx.task_ticket.deleteMany({ where: { id }});
            // bỏ liên kết với device
            await tx.task_device.deleteMany({ where: { id }});
            // deleteMany để không cần phải kiểm tra tồn tại 
            
            await tx.tasks.delete({ where: { id }});
            return { task };
        });

        const view = toTaskView(result.task);
        this.events.deleted(view, actor);
        return view;
    }

    private async changeStage(
        oldStage: TaskStage,
        { id, data, actor }: ChangeTaskStageMsg,
        actualTimes: { actual_start_at?: Date; actual_end_at?: Date } = {},
        deviceState?: DeviceState,
    ): Promise<TaskView> {
        const updated = await this.prisma.$transaction(async tx => {
            
            if (deviceState) {
                await tx.task_device.update({
                    where: { id }, data: { device_state: deviceState },
                });
            }
            const result = await tx.tasks.updateMany({
                where: { id, stage: oldStage },
                data: { stage: data.newStage, ...actualTimes },
            });

            if (result.count === 0) {
                const current = await tx.tasks.findUnique({
                    where: { id }, select: { id: true },
                });
                if (!current) throw new NotFoundException('Task not found');
                throw new ConflictException('Task stage changed; reload and retry');
            }

            return tx.tasks.findUniqueOrThrow({ 
                where: { id },
                include: this.taskInclude,
            });
        });
        const view = toTaskView(updated);
        this.events.stageChanged(view, oldStage, actor);
        return view;
    }

    async start({ id, actor }: TaskActionMsg): Promise<TaskView> {
        const task = await this.findById(id);
        if (!task.deviceId) throw new BadRequestException('This task has no device');
        const isAssignedToTask = await this.isAssignedToTask(task.id, actor.employeeId);
        if (!isAssignedToTask)
            throw new UnauthorizedException('Unauthorized to perform this action');

        if (task.stage !== TaskStage.TODO)
            throw new ForbiddenException('Can only start a TODO task');

        const msg: ChangeDeviceStateMsg = {
            id: task.deviceId,
            data: { newState: DeviceState.UNDER_MAINTENANCE },
            actor
        }
        await this.devices.changeDeviceState(msg);

        return this.changeStage(
            task.stage,
            { 
                id, 
                data: { newStage: TaskStage.IN_PROGRESS }, 
                actor 
            },
            { actual_start_at: new Date() },
        );
    }

    async end({ id, actor }: TaskActionMsg): Promise<TaskView> {
        const task = await this.findById(id);
        const isAssignedToTask = await this.isAssignedToTask(task.id, actor.employeeId);
        if (!isAssignedToTask)
            throw new UnauthorizedException('Unauthorized to perform this action');
        if (task.stage !== TaskStage.IN_PROGRESS)
            throw new ForbiddenException('Can only end an IN_PROGRESS task');

        if (task.deviceId) {
            const msg: ChangeDeviceStateMsg = {
                id: task.deviceId,
                data: { newState: DeviceState.TESTING },
                actor
            }
            await this.devices.changeDeviceState(msg);
        }

        return this.changeStage(
            task.stage,
            { 
                id, 
                data: { newStage: TaskStage.DONE }, 
                actor 
            },
            { actual_end_at: new Date() },
        );
    }

    async cancel({ id, actor }: CancelTaskMsg): Promise<TaskView> {
        const task = await this.findById(id);
        if (actor.employeeId !== task.creatorId)
            throw new UnauthorizedException('Unauthorized to perform this action');
        if (task.stage !== TaskStage.TODO)
            throw new ForbiddenException('Can only cancel a TODO task');

        return this.changeStage(
            task.stage, 
            { 
                id, 
                data: { newStage: TaskStage.CANCELLED }, 
                actor 
            }
        );
    }

    async reopen({ id, actor }: CancelTaskMsg): Promise<TaskView> {
        const task = await this.findById(id);
        if (actor.employeeId !== task.creatorId)
            throw new UnauthorizedException('Unauthorized to perform this action');
        if (task.stage !== TaskStage.CANCELLED)
            throw new ForbiddenException('Can only reopen a CANCELLED task');
        
        let deviceState: DeviceState | undefined = undefined;
        if (task.deviceId) {
            deviceState = (await this.devices.findDeviceById(task.deviceId)).state as DeviceState;
            const included: DeviceState[] = [
                DeviceState.AVAILABLE,
                DeviceState.IN_USE,
                DeviceState.BROKEN,
            ];
            if (!included.includes(deviceState)) {
                throw new ConflictException(`Cannot reopen task 
                    because device is in ${deviceState.toUpperCase()} state`);
            }
            // TESTING => đang nghiệm thu ở task khác 
            // UNDER_MAINTENANCE => đang được bảo trì/sửa chữa ở task khác 
            // AWAITING_PARTS => đang chờ linh kiện/vật tư ở task khác 
            // AWAITING_DISPOSED => đang chờ thanh lý thì không cần sửa
            // DISPOSED => đã thanh lý rồi thì không cần sửa
            // còn lại vẫn có khả năng đang ở trong 1 TODO task 
            // kiểm tra device của task có đang trong task khác đang thực hiện không
            const existed = await this.findAll({
                q: {
                    limit: 1,
                    deviceId: task.deviceId,
                    stage: TaskStage.TODO,
                    me: false
                },
                actor // ADMIN || MANAGER 
            });
            if (existed.items.length > 0) {
                throw new ConflictException('Device is currently in another task, complete that task before reopen this task');
            }
        }
        
        return this.changeStage(
            task.stage, 
            { 
                id, 
                data: { newStage: TaskStage.TODO }, 
                actor
            }, {},
            deviceState
        );
    }

    async evaluate({ id, data, actor}: ChangeTaskStageMsg): Promise<TaskView> {
        // đánh giá PASS hoặc FAIL
        const task = await this.findById(id);
        if (actor.employeeId !== task.creatorId)
            throw new UnauthorizedException('Unauthorized to perform this action');
        if (task.stage !== TaskStage.DONE)
            throw new ForbiddenException('Can only evaluate a DONE task');
        if (data.newStage !== TaskStage.PASS && data.newStage !== TaskStage.FAIL)
            throw new ForbiddenException('A task can only be evaluated as PASS or FAIL.');
        
        const acceptance = await this.prisma.acceptance_reports.findFirst({
            where: { task_id: id }, select: { id: true },
        });
        // cảnh báo nếu task chưa được nghiệm thu "Task chưa được nghiệm thu"
        if (!acceptance) throw new BadRequestException('This task has not yet been reviewed');

        if (task.deviceId && task.deviceState) {
            const dns = data.deviceNewState || task.deviceState;
            const msg: ChangeDeviceStateMsg = {
                id: task.deviceId,
                data: { newState: dns },
                actor
            }
            await this.devices.changeDeviceState(msg);
        }


        return this.changeStage(task.stage, { id, data, actor });
    }

    async stats({ q, employeeId }: TaskStatsMsg): Promise<TaskStatsSource> {
        const { from, to } = q;
        const where: Prisma.tasksWhereInput = {
            ...(employeeId !== undefined && {
                OR: [
                    { creator_id: employeeId },
                    { assignees: { some: { assignee_id: employeeId }}},
                ],
            }),
        };
        if (from || to) {
            const startAt: { gte?: Date; lt?: Date } = {};
            if (from) startAt.gte = new Date(`${from}T00:00:00.000Z`);
            if (to) {
                const toExclusive = new Date(`${to}T00:00:00.000Z`);
                toExclusive.setUTCDate(toExclusive.getUTCDate() + 1);
                startAt.lt = toExclusive;
            }
            where.scheduled_start_at = startAt;
        }
        
        const tasks = await this.prisma.tasks.findMany({
            where, select: { id: true, stage: true },
        });
        
        return { tasks };
    }
}
