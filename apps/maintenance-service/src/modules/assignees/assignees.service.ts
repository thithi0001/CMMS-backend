import {
    BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException
} from '@nestjs/common';
import { 
    Role, Paginated,
    AssigneeView,
    FindAssigneeMsg,
    DeleteAssigneeMsg,
    CreateAssigneeMsg,
    TaskStage,
} from '@app/shared';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { toAssigneeView } from '../views.mapper';
import { TasksService } from '../tasks/tasks.service';
import { AssigneeEventsPublisher } from '../../messaging/publishers/assignee-events.publisher';
import { UserEmployeesClient } from '../../messaging/clients/user-employees.client';

@Injectable()
export class AssigneesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly events: AssigneeEventsPublisher,
        private readonly employees: UserEmployeesClient,
    ) {}

    async findById(id: number): Promise<AssigneeView> {
        const assignee = await this.prisma.assignees.findUnique({ where: { id }});
        if (!assignee) throw new NotFoundException('Assignee not found');
        return toAssigneeView(assignee);
    }

    async findAll({ q, actor }: FindAssigneeMsg): Promise<Paginated<AssigneeView>> {
        const { page = 1, limit = 20, me = true } = q;
        const dateFilter = {
            ...(q.from !== undefined ? { gte: new Date(q.from) } : {}),
            ...(q.to !== undefined ? { lte: new Date(q.to) } : {}),
        };
        const canViewAll = (actor.roleCode === Role.ADMIN || actor.roleCode === Role.MANAGER);
        const userId = me || !canViewAll ? actor.employeeId : q.userId;
        const where: Prisma.assigneesWhereInput = {
            ...(userId && { assignee_id: userId }),
            ...(q.taskId && { task_id: q.taskId }),
            ...(Object.keys(dateFilter).length > 0 ? { created_at: dateFilter } : {}),
        };

        const [total, items] = await this.prisma.$transaction([
            this.prisma.assignees.count({ where }),
            this.prisma.assignees.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { created_at: 'desc' },
            })
        ]);

        return {
            items: items.map(toAssigneeView),
            total, page, limit
        }
    }

    async create({ dto, actor }: CreateAssigneeMsg): Promise<AssigneeView> {
        const assignee = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM tasks 
                WHERE id = ${dto.taskId}
                FOR UPDATE
            `;
            const task = await tx.tasks.findUnique({ 
                where: { id: dto.taskId }, 
                select: { stage: true, creator_id: true },
            });
            if (!task) throw new NotFoundException('Task not found');
            if (actor.employeeId !== task.creator_id)
                throw new UnauthorizedException('Unauthorized to perform this action');
            if (task.stage !== TaskStage.TODO && task.stage !== TaskStage.CANCELLED)
                throw new ConflictException('Can only assign TECHNICIAN to a TODO and CANCELLED task');
            
            const assigneeRoleCode = (await this.employees.findById(dto.assigneeId)).user.role.code;
            if (assigneeRoleCode !== Role.TECHNICIAN)
                throw new BadRequestException(`Cannot assign task to assigneeRoleCode}`);

            return tx.assignees.create({
                data: {
                    task_id: dto.taskId,
                    assignee_id: dto.assigneeId,
                },
            });
        });

        const view = toAssigneeView(assignee);
        this.events.created(view, actor.sub);
        return view;
    }

    async delete({ id, actor }: DeleteAssigneeMsg): Promise<AssigneeView> {
        const result = await this.prisma.$transaction(async tx => {
            const assignee = await tx.assignees.findUnique({ where: { id }});
            if (!assignee) throw new NotFoundException('Assignee not found');
            await tx.$queryRaw`
                SELECT id FROM tasks
                WHERE id = ${assignee.task_id}
                FOR UPDATE
            `;
            const task = await tx.tasks.findUnique({ 
                where: { id: assignee.task_id }, 
                select: { stage: true, creator_id: true },
            });
            if (!task) throw new NotFoundException('Task not found');
            if (task.stage !== TaskStage.TODO && task.stage !== TaskStage.CANCELLED)
                throw new ForbiddenException('Forbid to delete this assignee');
            if (actor.employeeId !== task.creator_id)
                throw new UnauthorizedException('Unauthorized to perform this action');

            await tx.assignees.delete({ where: { id }});
            return { assignee };
        });
        
        const view = toAssigneeView(result.assignee);
        this.events.deleted(view, actor.sub);
        return view;
    }
}
