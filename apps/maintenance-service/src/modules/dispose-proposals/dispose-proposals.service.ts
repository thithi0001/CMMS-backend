import {
    BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException
} from '@nestjs/common';
import { 
    Role, Paginated,
    UpdateDisposeProposalMsg,
    ConfirmDisposeProposalMsg,
    FindDisposeProposalMsg,
    CreateDisposeProposalMsg,
    DeleteDisposeProposalMsg,
    DisposeProposalView,
    ProposalStatus,
    TaskStage,
    DeviceState,
} from '@app/shared';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { toDisposeProposalView } from '../views.mapper';
import { TasksService } from '../tasks/tasks.service';
import { DisposeProposalEventsPublisher } from '../../messaging/publishers/dispose-proposal-events.publisher';

@Injectable()
export class DisposeProposalsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly tasks: TasksService,
        private readonly events: DisposeProposalEventsPublisher,
    ) {}

    async findById(id: number): Promise<DisposeProposalView> {
        const proposal = await this.prisma.dispose_proposals.findUnique({ where: { id }});
        if (!proposal) throw new NotFoundException('Dispose proposal not found');
        return toDisposeProposalView(proposal);
    }

    async findAll({ q, actor }: FindDisposeProposalMsg): Promise<Paginated<DisposeProposalView>> {
        const { page = 1, limit = 20, status = ProposalStatus.PENDING, me = true } = q;
        const dateFilter = {
            ...(q.from !== undefined ? { gte: new Date(q.from) } : {}),
            ...(q.to !== undefined ? { lte: new Date(q.to) } : {}),
        };
        const canViewAll = (actor.roleCode === Role.ADMIN || actor.roleCode === Role.MANAGER);
        const userId = me || !canViewAll ? actor.employeeId : q.userId;
        const where: Prisma.dispose_proposalsWhereInput = {
            status,
            ...(userId && { creator_id: userId }),
            ...(q.taskId && { task_id: q.taskId }),
            ...(q.deviceId && { device_id: q.deviceId }),
            ...(Object.keys(dateFilter).length > 0 ? { created_at: dateFilter } : {}),
        };

        const [total, items] = await this.prisma.$transaction([
            this.prisma.dispose_proposals.count({ where }),
            this.prisma.dispose_proposals.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { created_at: 'desc' },
            }),
        ]);

        return {
            items: items.map(toDisposeProposalView),
            total, page, limit
        }    
    }

    async create({ dto, actor }: CreateDisposeProposalMsg): Promise<DisposeProposalView> {
        const proposal = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM tasks
                WHERE id = ${dto.taskId}
                FOR UPDATE
            `;
            const task = await tx.tasks.findUnique({ 
                where: { id: dto.taskId }, 
                select: { stage: true, task_device: { select: { device_id: true }}},
            });
            if (!task) throw new NotFoundException('Task not found');
            if (!(await this.tasks.isAssignedToTask(dto.taskId, actor.employeeId)))
                throw new UnauthorizedException('Unauthorized to perform this action');
            if (task.stage !== TaskStage.IN_PROGRESS && task.stage !== TaskStage.DONE)
                throw new ConflictException('Can only create Proposal when task is IN PROGRESS or DONE');
            if (!task.task_device?.device_id)
                throw new ConflictException('Device is required');
            
            return tx.dispose_proposals.create({
                data: {
                    creator_id: actor.employeeId,
                    task_id: dto.taskId,
                    device_id: task.task_device.device_id,
                    content: dto.content,
                },
            });
        });

        const view = toDisposeProposalView(proposal);
        this.events.created(view, actor);
        return view;
    }

    async update({ id, data, actor }: UpdateDisposeProposalMsg): Promise<DisposeProposalView> {
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM dispose_proposals
                WHERE id = ${id}
                FOR UPDATE
            `;
            const proposal = await tx.dispose_proposals.findUnique({ where: { id }});
            if (!proposal) throw new NotFoundException('Proposal not found');
            if (proposal.status !== ProposalStatus.PENDING)
                throw new ForbiddenException('Proposal has already been confirmed');
            if (actor.employeeId !== proposal.creator_id) 
                throw new UnauthorizedException('Unauthorized to perform this action');

            const patch: Prisma.dispose_proposalsUpdateInput = { content: data.content };
            const changedFields = Object.entries(patch)
                .filter(([,v]) => v !== undefined)
                .map(([k]) => k);
            if (!changedFields.length) 
                return { proposal, changedFields };
    
            const updated = await tx.dispose_proposals.update({
                where: { id }, data: patch,
            });
            return { proposal: updated, changedFields };
        });
        
        const view = toDisposeProposalView(result.proposal);
        if (result.changedFields.length)
            this.events.updated(view, result.changedFields, actor);
        return view;
    }

    async confirm({ id, data, actor }: ConfirmDisposeProposalMsg): Promise<DisposeProposalView> {
        if (data.status === ProposalStatus.PENDING)
            throw new BadRequestException('Cannot pending a dispose proposal');

        const updated = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM dispose_proposals
                WHERE id = ${id}
                FOR UPDATE
            `;
            const proposal = await tx.dispose_proposals.findUnique({ where: { id }});
            if (!proposal) throw new NotFoundException('Proposal not found');
            if (!proposal.updated_at 
                || new Date(data.updatedAt).getTime() !== proposal.updated_at.getTime())
                throw new ConflictException('Data has changed; reload and retry');
            if (proposal.status !== ProposalStatus.PENDING)
                throw new ForbiddenException('Proposal has already been confirmed');

            // chuyển trạng thái thiết bị ban đầu về AWAITING_DISPOSED chờ 
            if (data.status === ProposalStatus.APPROVED)
                await tx.task_device.update({
                    where: { id: proposal.task_id }, data: { device_state: DeviceState.AWAITING_DISPOSED },
                });
            const task = await tx.tasks.findUnique({ 
                where: { id: proposal.task_id }, 
                select: { creator_id: true },
            });
            if (!task) throw new NotFoundException('Task not found');
            if (actor.employeeId !== task.creator_id) 
                throw new UnauthorizedException('Unauthorized to perform this action');
    
            return tx.dispose_proposals.update({
                where: { id }, data: { status: data.status },
            });
        });
        
        const view = toDisposeProposalView(updated);
        this.events.confirmed(view, actor);
        return view;
    }
    
    async delete({ id, actor }: DeleteDisposeProposalMsg): Promise<DisposeProposalView> {
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM dispose_proposals
                WHERE id = ${id}
                FOR UPDATE
            `;
            const proposal = await tx.dispose_proposals.findUnique({ where: { id }});
            if (!proposal) throw new NotFoundException('Proposal not found');
            if (proposal.status !== ProposalStatus.PENDING)
                throw new ForbiddenException('Forbid to delete this dispose proposal');
            if (actor.employeeId !== proposal.creator_id)
                throw new UnauthorizedException('Unauthorized to perform this action');
            
            await tx.dispose_proposals.delete({ where: { id }});
            return { proposal };
        });

        const view = toDisposeProposalView(result.proposal);
        this.events.deleted(view, actor);
        return view;
    }
}
