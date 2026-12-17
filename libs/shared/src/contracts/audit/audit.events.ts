import { AuditOutcome, AuditSeverity } from "./audit.enums";

export type AuditChangeValue = string | number | boolean | null;

export type AuditChange = {
    [key: string]: AuditChangeValue; // index signature, cho phép biểu diễn như JSON object khi truyển cho Prisma
    field: string;
    old: AuditChangeValue;
    new: AuditChangeValue;
};

export interface AuditDetail {
    module: string;
    action: string;
    entityType?: string;
    entityId?: number;
    entityLabel?: string;
    outcome?: AuditOutcome;
    severity?: AuditSeverity;
    summary: string;
    changes?: AuditChange[];
    /**
     * example
     * changes: [
     *  {
     *      "field": "model",
     *      "old": "Dell Latitude 5420",
     *      "new": "Dell Latitude 5530"
     *  },
     *  ...
     * ]
     */
}