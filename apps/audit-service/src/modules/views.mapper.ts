import { AuditView } from "@app/shared";
import type { audit_logs } from '../prisma/generated/client';

export function toAuditView(audit: audit_logs): AuditView {
    return {
        id: audit.id,
        
    };
}