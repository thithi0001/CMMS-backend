import {
    ConflictException, ForbiddenException, Injectable, Logger, NotFoundException
} from '@nestjs/common';
import { Prisma } from '../prisma/generated/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditDetail, AuditView, EventEnvelope, FindAuditMsg, Paginated, Role } from '@app/shared';
import { toAuditView } from './views.mapper';

@Injectable()
export class AuditsService {
    constructor(
        private readonly prisma: PrismaService,
    ) {}

    async create(event: EventEnvelope<any>, auditSource: AuditDetail) {
        await this.prisma.audit_logs.create({
            data: {
                event_id: event.eventId,
                correlation_id: event.correlationId,
                event_type: event.type,
                source: event.source,
                occurred_at: new Date(event.occurredAt),
                payload: event.data,
                ...(event.actor && {
                    actor_id: event.actor.id,
                    actor_employee_id: event.actor.employeeId,
                    actor_code: event.actor.code,
                    actor_role: event.actor.role,
                }),
                module: auditSource.module,
                action: auditSource.action,
                entity_type: auditSource.entityType,
                entity_id: auditSource.entityId,
                entity_label: auditSource.entityLabel,
                outcome: auditSource.outcome,
                severity: auditSource.severity,
                summary: auditSource.summary,
                changes: auditSource.changes?.map(({ field, old, new: newValue }) => ({
                    field,
                    old,
                    new: newValue,
                })),
            }
        });
    }

    async findAll({ q, actor }: FindAuditMsg): Promise<Paginated<AuditView>> {
        const { page = 1, limit = 20, me = false } = q;
        const dateFilter = {
            ...(q.from !== undefined ? { gte: new Date(q.from) } : {}),
            ...(q.to !== undefined ? { lte: new Date(q.to) } : {}),
        };
        const canViewAll = (actor.roleCode === Role.ADMIN);
        const userId = me || !canViewAll ? actor.employeeId : q.userId;
        const where: Prisma.audit_logsWhereInput = {
            ...(userId && { actor_id: userId }),
            ...(q.search && { summary: { contains: q.search, mode: 'insensitive' }}),
            ...(q.module && {
                OR: [
                    { module: { startsWith: q.module, mode: 'insensitive' }},
                    { entity_type: { startsWith: q.module, mode: 'insensitive' }},
                ],
            }),
            ...(q.source && { source: { startsWith: q.source, mode: 'insensitive' }}),
            ...(q.action && { action: { startsWith: q.source, mode: 'insensitive' }}),
            ...(q.label && { entity_label: { startsWith: q.label, mode: 'insensitive' }}),
            ...(q.actor && { actor_code: { startsWith: q.actor, mode: 'insensitive' }}),
            ...(Object.keys(dateFilter).length > 0 ? { occurred_at: dateFilter } : {}),
        };

        const [total, items] = await this.prisma.$transaction([
            this.prisma.audit_logs.count({ where }),
            this.prisma.audit_logs.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: [
                    { occurred_at: 'desc' },
                    { severity: 'desc' }, // critical > warning > info 
                    { recorded_at: 'desc' },
                ],
            }),
        ]);

        return {
            items: items.map(toAuditView),
            total, page, limit
        }
    }
}
