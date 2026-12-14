import { AuditOutcome, AuditSeverity } from "./audit.enums";

export interface AuditDetail {
    module: string;
    action: string;
    entityType: string;
    entityId?: number;
    entityLabel?: string;
    outcome?: AuditOutcome;
    severity?: AuditSeverity;
    summary: string;
    changes?: any; 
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