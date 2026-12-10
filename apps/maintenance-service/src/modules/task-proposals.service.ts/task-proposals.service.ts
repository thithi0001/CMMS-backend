import {
    BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException
} from '@nestjs/common';
import { 
    Role, Paginated,
    UpdateTaskProposalMsg,
    ConfirmTaskProposalMsg,
    FindTaskProposalMsg,
    CreateTaskProposalMsg,
    DeleteTaskProposalMsg,
    TaskProposalView,
    ProposalStatus,
    TaskStage,
} from '@app/shared';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { toTaskProposalView } from '../views.mapper';
import { TasksService } from '../tasks/tasks.service';
import { TaskProposalEventsPublisher } from '../../messaging/publishers/task-proposal-events.publisher';

@Injectable()
export class TaskProposalsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly tasks: TasksService,
        private readonly events: TaskProposalEventsPublisher,
    ) {}

    async findById(id: number): Promise<TaskProposalView> {
        const proposal = await this.prisma.task_proposals.findUnique({ where: { id }});
        if (!proposal) throw new NotFoundException('Task proposal not found');
        return toTaskProposalView(proposal);
    }

    async findAll({ q, actor }: FindTaskProposalMsg): Promise<Paginated<TaskProposalView>> {
        const { page = 1, limit = 20, status = ProposalStatus.PENDING, me = true } = q;
        const dateFilter = {
            ...(q.from !== undefined ? { gte: new Date(q.from) } : {}),
            ...(q.to !== undefined ? { lte: new Date(q.to) } : {}),
        };
        const canViewAll = (actor.roleCode === Role.ADMIN || actor.roleCode === Role.MANAGER);
        const userId = me || !canViewAll ? actor.employeeId : q.userId;
        const where: Prisma.task_proposalsWhereInput = {
            status,
            ...(userId && { creator_id: userId }),
            ...(q.taskId && { task_id: q.taskId }),
            ...(Object.keys(dateFilter).length > 0 ? { created_at: dateFilter } : {}),
        };

        const [total, items] = await this.prisma.$transaction([
            this.prisma.task_proposals.count({ where }),
            this.prisma.task_proposals.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { created_at: 'desc' },
            }),
        ]);

        return {
            items: items.map(toTaskProposalView),
            total, page, limit
        }    
    }

    async create({ dto, actor }: CreateTaskProposalMsg): Promise<TaskProposalView> {
        const proposal = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM tasks
                WHERE id = ${dto.taskId}
                FOR UPDATE
            `;
            const task = await tx.tasks.findUnique({ 
                where: { id: dto.taskId }, 
                select: { stage: true },
            });
            if (!task) throw new NotFoundException('Task not found');
            if (task.stage !== TaskStage.TODO)
                throw new ForbiddenException('Forbid to create task proposal');
            
            const allowed = (await this.tasks.isAssignedToTask(dto.taskId, actor.employeeId))
                || (await this.tasks.isRelatedToTask(dto.taskId, actor.employeeId));
            if (!allowed) throw new UnauthorizedException('Unauthorized to perform this action');
            
            return tx.task_proposals.create({
                data: {
                    creator_id: actor.employeeId,
                    task_id: dto.taskId,
                    content: dto.content,
                },
            });
        });

        const view = toTaskProposalView(proposal);
        this.events.created(view, actor.sub);
        return view;
    }

    async update({ id, data, actor }: UpdateTaskProposalMsg): Promise<TaskProposalView> {
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM task_proposals
                WHERE id = ${id}
                FOR UPDATE
            `;
            const proposal = await tx.task_proposals.findUnique({ where: { id }});
            if (!proposal) throw new NotFoundException('Proposal not found');
            if (proposal.status !== ProposalStatus.PENDING)
                throw new ForbiddenException('Proposal has already been confirmed');
            if (actor.employeeId !== proposal.creator_id) 
                throw new UnauthorizedException('Unauthorized to perform this action');

            const patch: Prisma.task_proposalsUpdateInput = { content: data.content };
            const changedFields = Object.entries(patch)
                .filter(([,v]) => v !== undefined)
                .map(([k]) => k);
            if (!changedFields.length) 
                return { proposal, changedFields };
    
            const updated = await tx.task_proposals.update({
                where: { id }, data: patch,
            });
            return { proposal: updated, changedFields };
        });
        
        const view = toTaskProposalView(result.proposal);
        if (result.changedFields.length)
            this.events.updated(view, result.changedFields, actor.sub);
        return view;
    }

    async confirm({ id, data, actor }: ConfirmTaskProposalMsg): Promise<TaskProposalView> {
        if (data.status === ProposalStatus.PENDING)
            throw new BadRequestException('Cannot pending a task proposal');

        const updated = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM task_proposals
                WHERE id = ${id}
                FOR UPDATE
            `;
            const proposal = await tx.task_proposals.findUnique({ where: { id }});
            if (!proposal) throw new NotFoundException('Proposal not found');
            if (!proposal.updated_at 
                || new Date(data.updatedAt).getTime() !== proposal.updated_at.getTime())
                throw new ConflictException('Data has changed; reload and retry');
            if (proposal.status !== ProposalStatus.PENDING)
                throw new ForbiddenException('Proposal has already been confirmed');

            const task = await tx.tasks.findUnique({ 
                where: { id: proposal.task_id }, 
                select: { creator_id: true },
            });
            if (!task) throw new NotFoundException('Task not found');
            if (actor.employeeId !== task.creator_id) 
                throw new UnauthorizedException('Unauthorized to perform this action');
    
            return tx.task_proposals.update({
                where: { id }, data: { status: data.status },
            });
        });
        
        const view = toTaskProposalView(updated);
        this.events.confirmed(view, actor.sub);
        return view;
    }
    
    async delete({ id, actor }: DeleteTaskProposalMsg): Promise<TaskProposalView> {
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM task_proposals
                WHERE id = ${id}
                FOR UPDATE
            `;
            const proposal = await tx.task_proposals.findUnique({ where: { id }});
            if (!proposal) throw new NotFoundException('Proposal not found');
            if (proposal.status !== ProposalStatus.PENDING)
                throw new ForbiddenException('Forbid to delete this task proposal');
            if (actor.employeeId !== proposal.creator_id)
                throw new UnauthorizedException('Unauthorized to perform this action');
            
            await tx.task_proposals.delete({ where: { id }});
            return { proposal };
        });

        const view = toTaskProposalView(result.proposal);
        this.events.deleted(view, actor.sub);
        return view;
    }
}
