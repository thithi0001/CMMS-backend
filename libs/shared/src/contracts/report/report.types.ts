import { DeviceState } from '../device/device.enums';
import { TaskStage } from '../maintenance';

export interface ReportView<T> {
    from: string;
    to: string;
    data: T;
}

export interface UserStats {
    user: Record<string, number>;
    active: Record<string, number>;
    inactive: Record<string, number>;
}

export interface DeviceStats {
    device: { total: number } & Record<DeviceState, number>;
    topBrokenDevice: Array<{
        device: { id: number; code: string };
        brokenCount: number;
    }>;
}

export interface TaskStats {
    task: { total: number } & Record<TaskStage, number>;
}

export interface TicketStats {
    // ticket: { total: number } & Record<string, number>;
}