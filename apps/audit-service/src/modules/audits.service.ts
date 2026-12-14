import {
    ConflictException, ForbiddenException, Injectable, Logger, NotFoundException
} from '@nestjs/common';
import { Prisma } from '../prisma/generated/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditDetail, AuditView, CreateAuditMsg, EventEnvelope, FindAuditMsg, myParseDate, Paginated } from '@app/shared';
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
                changes: auditSource.changes,
            }
        });
    }

    async findAll({ q, actor }: FindAuditMsg) {


    }
}
