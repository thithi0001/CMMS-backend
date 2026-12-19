import { DeviceState } from "../device";
import { Priority, TaskStage, TaskTag, AcceptanceStatus, ProposalStatus } from "./maintenance.enums";

export interface TaskView {
    id: number;
    creatorId: number;
    ticketId?: number;
    deviceId?: number;
    // không cần hiển thị, chỉ là lưu lại trạng thái ban đầu trước khi bảo dưỡng của thiết bị
    deviceState?: DeviceState; 
    tag: TaskTag;
    stage: TaskStage;
    title: string;
    content: string;
    scheduledStartAt?: string;
    scheduledEndAt?: string;
    actualStartAt?: string;
    actualEndAt?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface TaskStatsSource {
    tasks: Array<{
        id: number;
        stage: TaskStage;
    }>;
}

export interface TicketView {
    id: number;
    creatorId: number;
    deviceId: number;
    confirmerId?: number;
    isConfirmed: boolean;
    priority: Priority;
    description?: string | null;
    isResolved: boolean;
    imgUrl?: string | null;
    createdAt?: string;
    updatedAt?: string;
}

export interface TicketStatsSource {
    tickets: Array<{
        id: number;
        priority: Priority;
        is_confirmed: boolean;
        is_resolved: boolean;
    }>;
}

export interface TaskProposalView {
    id: number;
    creatorId: number;
    taskId: number;
    content?: string | null;
    status: string;
    approvedAt?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface DamageReportView {
    id: number;
    creatorId: number;
    taskId: number;
    deviceId: number;
    confirmerId?: number;
    content?: string | null;
    status: ProposalStatus;
    confirmedAt?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface DisposeProposalView {
    id: number;
    creatorId: number;
    taskId: number;
    deviceId: number;
    content?: string | null;
    status: string;
    approvedAt?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface AcceptanceView {
    id: number;
    creatorId: number;
    taskId: number;
    content?: string;
    review?: string;
    status: AcceptanceStatus;
    approver_id?: number | null;
    approvedAt?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface AssigneeView {
    id: number;
    assigneeId: number;
    taskId: number;
    createdAt?: string;
    updatedAt?: string;
}

export interface DeviceHistoryTaskItem {
    kind: 'task';
    occurredAt?: string;
    task: TaskView;
    ticket?: TicketView;
    damageReports: DamageReportView[];
    acceptanceReports: AcceptanceView[];
}

export interface DeviceHistoryTicketItem {
    kind: 'ticket';
    occurredAt?: string;
    ticket: TicketView;
}

export type DeviceHistoryItem = DeviceHistoryTaskItem | DeviceHistoryTicketItem;
