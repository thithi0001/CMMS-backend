// function ghép cụm từ viết tắt & entity id 
// danh sách các từ viết tắt để truyển vào function 
export const Label = {
    ACCEPTANCE: 'ACPT',
    ASSIGNEE: 'ASGE',
    DAMAGE_REPORT: 'DMGR',
    DISPOSE_PROPOSAL: 'DSPR',
    TASK_PROPOSAL: 'TPRP',
    TASK: 'TASK',
    TICKET: 'TICK',
    ASSIGN_DEVICE: 'ASGD',
    DEVICE_EMPLOYEE: 'DEMP',
    HANDOVER_DEVICE: 'HAND',
    RETRIEVE_DEVICE: 'RETR',
    REQUIRE_ITEM: 'RQIT',
    USAGE_ITEM: 'USAG',
} as const;
export type Label = (typeof Label)[keyof typeof Label];

export function toLabel(prefix: Label, suffix: any): string {
    return prefix.concat('-', String(suffix));
}
