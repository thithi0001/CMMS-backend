import { AuditView } from "@app/shared";
import type { audit_logs } from '../prisma/generated/client';

export function toAuditView(audit: audit_logs): AuditView {
    return {
        id: audit.id,
        source: audit.source,
        // eventType: audit.event_type,
        summary: audit.summary,
        severity: audit.severity,
        occurredAt: audit.occurred_at.toISOString(),
        module: audit.module,
        action: audit.action,
        entity: {
            type: audit.entity_type,
            id: audit.entity_id,
            label: audit.entity_label,
        },
        payload: audit.payload,
        changes: audit.changes,
        actor: {
            id: audit.actor_id,
            employeeId: audit.actor_employee_id,
            code: audit.actor_code,
            role: audit.actor_role,
        },
    };
}