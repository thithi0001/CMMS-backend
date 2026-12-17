export const AuditSeverity = {
    INFO: 'info',
    WARNING: 'warning',
    CRITICAL: 'critical',
} as const;
export type AuditSeverity = (typeof AuditSeverity)[keyof typeof AuditSeverity];

export const AuditOutcome = {
    SUCCESS: 'success',
    FAILURE: 'failure',
} as const;
export type AuditOutcome = (typeof AuditOutcome)[keyof typeof AuditOutcome];

