import {
    BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException
} from '@nestjs/common';
import { 
    Role, Paginated,
    DamageReportView,
    FindDamageReportMsg,
    CreateDamageReportMsg,
    UpdateDamageReportMsg,
    ConfirmDamageReportMsg,
    DeleteDamageReportMsg,
    ProposalStatus,
    TaskStage,
} from '@app/shared';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { toDamageReportView } from '../views.mapper';
import { TasksService } from '../tasks/tasks.service';
import { DamageReportEventsPublisher } from '../../messaging/publishers/damage-report-events.publisher';

@Injectable()
export class DamageReportsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly tasks: TasksService,
        private readonly events: DamageReportEventsPublisher,
    ) {}

    async findById(id: number): Promise<DamageReportView> {
        const report = await this.prisma.damage_reports.findUnique({ where: { id }});
        if (!report) throw new NotFoundException('Damage report not found');
        return toDamageReportView(report);   
    }

    async findAll({ q, actor }: FindDamageReportMsg): Promise<Paginated<DamageReportView>> {
        const { page = 1, limit = 20, status = ProposalStatus.PENDING, me = true } = q;
        const dateFilter = {
            ...(q.from !== undefined ? { gte: new Date(q.from) } : {}),
            ...(q.to !== undefined ? { lte: new Date(q.to) } : {}),
        };
        const canViewAll = (actor.roleCode === Role.ADMIN || actor.roleCode === Role.MANAGER);
        const userId = me || !canViewAll ? actor.employeeId : q.userId;
        const where: Prisma.damage_reportsWhereInput = {
            status,
            ...(userId && {
                OR: [
                    { creator_id: userId },
                    { confirmer_id: userId },
                ],
            }),
            ...(q.taskId && { task_id: q.taskId }),
            ...(q.deviceId && { device_id: q.deviceId }),
            ...(Object.keys(dateFilter).length > 0 ? { created_at: dateFilter } : {}),
        };

        const [total, items] = await this.prisma.$transaction([
            this.prisma.damage_reports.count({ where }),
            this.prisma.damage_reports.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { created_at: 'desc' },
            }),
        ]);

        return {
            items: items.map(toDamageReportView),
            total, page, limit
        }
    }

    async create({ dto, actor }: CreateDamageReportMsg): Promise<DamageReportView> {
        const report = await this.prisma.$transaction(async tx => {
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
            if (task.stage !== TaskStage.IN_PROGRESS)
                throw new ConflictException('Can only create Damage report when task is IN PROGRESS');
            if (!task.task_device?.device_id)
                throw new ConflictException('Device is required');
            if (!(await this.tasks.isAssignedToTask(dto.taskId, actor.employeeId)))
                throw new UnauthorizedException('Unauthorized to perform this action');
    
            return tx.damage_reports.create({
                data: {
                    creator_id: actor.employeeId,
                    task_id: dto.taskId,
                    device_id: task.task_device.device_id,
                    content: dto.content,
                },
            });
        });

        const view = toDamageReportView(report);
        this.events.created(view, actor.sub);
        return view;
    }
    
    async update({ id, data, actor }: UpdateDamageReportMsg): Promise<DamageReportView> {
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM damage_reports
                WHERE id = ${id}
                FOR UPDATE
            `;
            const report = await tx.damage_reports.findUnique({ where: { id }});
            if (!report) throw new NotFoundException('Damage report not found');
            if (actor.employeeId !== report.creator_id)
                throw new UnauthorizedException('Unauthorized to perform this action');
            if (report.status === ProposalStatus.APPROVED)
                throw new ForbiddenException('Damage report has already been approved');
    
            // dành cho trường hợp update khi đã bị reject -> chuyển về pending để chờ xác nhận lại
            // hoặc đang pending
            const reportStatus = report.status as ProposalStatus;
            const isRejected = (reportStatus === ProposalStatus.REJECTED);
            const patch: Prisma.damage_reportsUpdateInput = {
                content: data.content,
                ...((isRejected && data.content) && {
                    status: ProposalStatus.PENDING,
                    confirmer_id: null,
                    confirmed_at: null,
                }),
            };
            const changedFields = Object.entries(patch)
                .filter(([,v]) => v !== undefined)
                .map(([k]) => k);
            if (!changedFields.length) 
                return { report, changedFields };
    
            const updated = await tx.damage_reports.update({
                where: { id }, data: patch, 
            });

            return { report: updated, changedFields };
        });

        const view = toDamageReportView(result.report);
        if (result.changedFields.length)
            this.events.updated(view, result.changedFields, actor.sub);
        return view;
    }

    async confirm({ id, data, actor }: ConfirmDamageReportMsg): Promise<DamageReportView> {
        if (data.status === ProposalStatus.PENDING) 
            throw new BadRequestException('Cannot pending a damage report');

        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM damage_reports
                WHERE id = ${id}
                FOR UPDATE
            `;
            const report = await tx.damage_reports.findUnique({ where: { id }});
            if (!report) throw new NotFoundException('Damage report not found');
            if (!report.updated_at 
                || new Date(data.updatedAt).getTime() !== report.updated_at.getTime())
                throw new ConflictException('Data has changed; reload and retry');
            if (report.status !== ProposalStatus.PENDING)
                throw new ForbiddenException('Forbid to confirm this damage report');
            // chỉ cho e hoặc m xác nhận
            if (!(await this.tasks.isRelatedToTask(report.task_id, actor.employeeId)))
                throw new UnauthorizedException('Unauthorized to perform this action');

            return await tx.damage_reports.update({
                where: { id }, data: {
                    status: data.status,
                    confirmer_id: actor.employeeId,
                    confirmed_at: new Date(),
                }, 
            });
        });
        
        const view = toDamageReportView(result);
        this.events.confirmed(view, actor.sub);
        return view;
    }

    async delete({ id, actor }: DeleteDamageReportMsg): Promise<DamageReportView> {
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM damage_reports
                WHERE id = ${id}
                FOR UPDATE
            `;
            const report = await tx.damage_reports.findUnique({ where: { id }});
            if (!report) throw new NotFoundException('Damage report not found');
            if (report.status !== ProposalStatus.PENDING)
                throw new ForbiddenException('Damage report has been confirmed');
            if (actor.employeeId !== report.creator_id)
                throw new UnauthorizedException('Unauthorized to perform this action');
            
            await tx.damage_reports.delete({ where: { id }});
            return { report };
        });

        const view = toDamageReportView(result.report);
        this.events.deleted(view, actor.sub);
        return view;
    }
}
