import {
    BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException
} from '@nestjs/common';
import { 
    Role, Paginated,
    AcceptanceView,
    FindAcceptanceMsg,
    CreateAcceptanceMsg,
    UpdateAcceptanceMsg,
    ConfirmAcceptanceMsg,
    DeleteAcceptanceMsg,
    TaskStage,
    AcceptanceStatus, 
} from '@app/shared';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { toAcceptanceView } from '../views.mapper';
import { TasksService } from '../tasks/tasks.service';
import { AcceptanceEventsPublisher } from '../../messaging/publishers/acceptance-events.publisher';

@Injectable()
export class AcceptancesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly tasks: TasksService,
        private readonly events: AcceptanceEventsPublisher,
    ) {}

    async findById(id: number): Promise<AcceptanceView> {
        const acceptance = await this.prisma.acceptance_reports.findUnique({ where: { id }});
        if (!acceptance) throw new NotFoundException('Acceptance report not found');
        return toAcceptanceView(acceptance);
    }

    async findAll({ q, actor }: FindAcceptanceMsg): Promise<Paginated<AcceptanceView>> {
        const { page = 1, limit = 20, status = AcceptanceStatus.PENDING, me = true } = q;
        const dateFilter = {
            ...(q.from !== undefined ? { gte: new Date(q.from) } : {}),
            ...(q.to !== undefined ? { lte: new Date(q.to) } : {}),
        };
        const canViewAll = (actor.roleCode === Role.ADMIN || actor.roleCode === Role.MANAGER);
        const userId = me || !canViewAll ? actor.employeeId : q.userId;
        const where: Prisma.acceptance_reportsWhereInput = {
            status,
            ...(userId && { creator_id: userId }),
            ...(q.taskId && { task_id: q.taskId }),
            ...(Object.keys(dateFilter).length > 0 ? { created_at: dateFilter } : {}),
        };

        const [total, items] = await this.prisma.$transaction([
            this.prisma.acceptance_reports.count({ where }),
            this.prisma.acceptance_reports.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { created_at: 'desc' },
            }),
        ]);

        return {
            items: items.map(toAcceptanceView),
            total, page, limit
        }
    }

    async create({ dto, actor }: CreateAcceptanceMsg): Promise<AcceptanceView> {
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM tasks 
                WHERE id = ${dto.taskId}
                FOR UPDATE
            `;
            const task = await tx.tasks.findUnique({ 
                where: { id: dto.taskId }, select: { stage: true },
            });
            if (!task) throw new NotFoundException('Task not found');
            if (task.stage !== TaskStage.IN_PROGRESS && task.stage !== TaskStage.DONE)
                throw new ForbiddenException('Forbid to create acceptance report');
            if (!(await this.tasks.isAssignedToTask(dto.taskId, actor.employeeId)))
                throw new UnauthorizedException('Unauthorized to perform this action');
            
            const acceptance = await tx.acceptance_reports.create({
                data: {
                    creator_id: actor.employeeId,
                    task_id: dto.taskId,
                    content: dto.content,
                },
            });
            return { acceptance };
        });

        const view = toAcceptanceView(result.acceptance);
        this.events.created(view, actor.sub);
        return view;
    }

    // cho tech update trước khi được duyệt
    // cho manager duyệt, xong cập nhật task stage
    async update({ id, data, actor }: UpdateAcceptanceMsg): Promise<AcceptanceView> {
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM acceptance_reports
                WHERE id = ${id}
                FOR UPDATE
            `;
            const acceptance = await tx.acceptance_reports.findUnique({ where: { id }});
            if (!acceptance) throw new NotFoundException('Acceptance report not found');
            if (acceptance.status !== AcceptanceStatus.PENDING)
                throw new ForbiddenException('Acceptance report has already been confirmed');
            if (actor.employeeId !== acceptance.creator_id)
                throw new UnauthorizedException('Unauthorized to perform this action');
            
            const patch: Prisma.acceptance_reportsUpdateInput = { content: data.content };
            const changedFields = Object.entries(patch)
                .filter(([,v]) => v !== undefined)
                .map(([k]) => k);
            if (!changedFields.length) return { acceptance, changedFields };
    
            const updated = await tx.acceptance_reports.update({
                where: { id }, data: patch,
            });
            return { acceptance: updated, changedFields };
        });
        
        const view = toAcceptanceView(result.acceptance);
        if (result.changedFields.length)
            this.events.updated(view, result.changedFields, actor.sub);
        return view;
    }

    // cho m hoặc e nghiệm thu
    async confirm({ id, data, actor }: ConfirmAcceptanceMsg): Promise<AcceptanceView> {
        if (data.status === AcceptanceStatus.PENDING)
            throw new BadRequestException('Cannot pending an acceptance request');
        
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM acceptance_reports
                WHERE id = ${id}
                FOR UPDATE
            `;
            const acceptance = await tx.acceptance_reports.findUnique({ where: { id }});
            if (!acceptance) throw new NotFoundException('Acceptance report not found');
            if (!acceptance.updated_at 
                || new Date(data.updatedAt).getTime() !== acceptance.updated_at.getTime())
                throw new ConflictException('Data has changed; reload and retry');
            if (acceptance.status !== AcceptanceStatus.PENDING)
                throw new ForbiddenException('Acceptance report has already been confirmed');
            if (!(await this.tasks.isRelatedToTask(acceptance.task_id, actor.employeeId)))
                throw new UnauthorizedException('Unauthorized to perform this action');
            
            const patch: Prisma.acceptance_reportsUpdateInput = { 
                review: data.review,
                ...(data.status && {
                    status: data.status,
                    approver_id: actor.employeeId,
                    approved_at: new Date(),
                }),
            };
            const changedFields = Object.entries(patch)
                .filter(([,v]) => v !== undefined)
                .map(([k]) => k);
            if (!changedFields.length) return { acceptance, changedFields };
    
            const updated = await tx.acceptance_reports.update({
                where: { id }, data: patch,
            });
            return { acceptance: updated, changedFields };
        });

        const view = toAcceptanceView(result.acceptance);
        if (result.changedFields.length)
            this.events.confirmed(view, result.changedFields, actor.sub);
        return view;
    }

    async delete({ id, actor }: DeleteAcceptanceMsg): Promise<AcceptanceView> {
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM acceptance_reports
                WHERE id = ${id}
                FOR UPDATE
            `;
            const acceptance = await tx.acceptance_reports.findUnique({ where: { id }});
            if (!acceptance) throw new NotFoundException('Acceptance report not found');
            if (acceptance.status !== AcceptanceStatus.PENDING)
                throw new ForbiddenException('Forbid to delete this acceptance report');
            if (actor.employeeId !== acceptance.creator_id)
                throw new UnauthorizedException('Unauthorized to perform this action');

            await tx.acceptance_reports.delete({ where: { id }});
            return { acceptance };
        });

        const view = toAcceptanceView(result.acceptance);
        this.events.deleted(view, actor.sub);
        return view;
    }
}
