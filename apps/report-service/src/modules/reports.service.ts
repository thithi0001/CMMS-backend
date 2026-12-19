import {
    BadRequestException,
    GatewayTimeoutException,
    Injectable,
    ServiceUnavailableException,
} from '@nestjs/common';
import { DeviceState, Role, TaskStage, TimeFrame } from '@app/shared';
import type {
    TicketStats, TicketStatsSource, ReportTicketMsg, 
    TaskStats, TaskStatsSource, ReportTaskMsg,
    DeviceStats, DeviceStatsSource, ReportDeviceMsg,
    UserStats, UserStatsSource, ReportQueryDto,
} from '@app/shared';
import { UsersClient } from '../messaging/clients/user.client';
import { DevicesClient } from '../messaging/clients/device.clients';
import { MaintenanceClient } from '../messaging/clients/maintenance.clients';

@Injectable()
export class ReportsService {
    constructor(
        private readonly usersClient: UsersClient,
        private readonly devicesClient: DevicesClient,
        private readonly maintenanceClient: MaintenanceClient,
    ) {}

    private resolveTimeFilter(q: ReportQueryDto) {
        if (!q.from && !q.to && !q.timeFrame) {
            // lấy toàn bộ dữ liệu từ lúc hệ thống hoạt động đến hiện tại
            return { from: undefined, to: undefined };
        }

        if (q.from || q.to) {
            if (q.from && q.to && q.from > q.to) 
                throw new BadRequestException('from must not be later than to');
            return { from: q.from, to: q.to };
        }

        const now = new Date();
        const year = q.years ?? now.getFullYear();
        const timeFrame = q.timeFrame ?? TimeFrame.MONTH;
        let start: Date, end: Date;

        switch (timeFrame) {
            case TimeFrame.DAY:
                if (q.timeValue !== undefined && (q.timeValue < 1 || q.timeValue > 365)) {
                    throw new BadRequestException('DAY timeValue must be between 1 and 365');
                }
                start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (q.timeValue ?? 7));
                end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                break;

            case TimeFrame.MONTH:
                if (q.timeValue !== undefined && (q.timeValue < 1 || q.timeValue > 12)) {
                    throw new BadRequestException('MONTH timeValue must be between 1 and 12');
                }
                {
                    const month = q.timeValue ?? now.getMonth() + 1;
                    start = new Date(year, month - 1, 1);
                    end = new Date(year, month, 0);
                }
                break;

            case TimeFrame.QUARTER:
                if (q.timeValue !== undefined && (q.timeValue < 1 || q.timeValue > 4)) {
                    throw new BadRequestException('QUARTER timeValue must be between 1 and 4');
                }
                {
                    const quarter = q.timeValue ?? Math.floor(now.getMonth() / 3) + 1;
                    const firstMonth = (quarter - 1) * 3;
                    start = new Date(year, firstMonth, 1);
                    end = new Date(year, firstMonth + 3, 0);
                }
                break;

            case TimeFrame.YEAR:
                start = new Date(year, 0, 1);
                end = new Date(year, 12, 0);
                break;

            default:
                throw new BadRequestException(`Unsupported timeFrame: ${timeFrame}`);
        }

        return {
            from: this.formatDate(start),
            to: this.formatDate(end),
        };
    }

    private formatDate(date: Date): string {
        const year = String(date.getFullYear()).padStart(4, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
        // T00:00:00.000Z
    }

    private async requestFromService<T>(serviceName: string, request: () => Promise<T>): Promise<T> {
        try {
            return await request();
        } catch (error) {
            if (error instanceof GatewayTimeoutException)
                throw new GatewayTimeoutException(`${serviceName} service did not respond in time`);
            if (error instanceof ServiceUnavailableException)
                throw new ServiceUnavailableException(
                    `Unable to load ${serviceName} statistics because ${serviceName} service is unavailable`,
                );
            throw error;
        }
    }

    async getUserStats(): Promise<UserStats> {
        const source: UserStatsSource = await this.requestFromService(
            'User', () => this.usersClient.userStats(),
        );

        if (!source || !Array.isArray(source.users) || !Array.isArray(source.roles)) {
            throw new ServiceUnavailableException('User service returned no user statistics data');
        }

        const stats: UserStats = {
            user: { total: source.users.length },
            active: { total: 0 },
            inactive: { total: 0 },
        };

        for (const role of source.roles) {
            const roleCode = role.code;
            stats.user[roleCode] = 0;
            stats.active[roleCode] = 0;
            stats.inactive[roleCode] = 0;
        }

        for (const user of source.users) {
            const roleCode = user.roles.code;
            stats.user[roleCode] = (stats.user[roleCode] ?? 0) + 1;
            const statusStats = user.is_active ? stats.active : stats.inactive;
            statusStats.total += 1;
            statusStats[roleCode] = (statusStats[roleCode] ?? 0) + 1;
        }

        return stats;
    }

    async getDeviceStats({ q, actor }: ReportDeviceMsg): Promise<DeviceStats> {
        const { me } = q;
        const canViewAll = actor.roleCode === Role.ADMIN || actor.roleCode === Role.MANAGER;
        const employeeId = me || !canViewAll ? actor.employeeId : undefined;
        const timeFilter = this.resolveTimeFilter(q);
        const topLimit = q.topBrokenDevice ?? 5;

        const source: DeviceStatsSource = await this.requestFromService(
            'Device', () => this.devicesClient.deviceStats({ q: timeFilter, employeeId}),
        );

        if (!source || !Array.isArray(source.devices) || !Array.isArray(source.brokenTransitions)) {
            throw new ServiceUnavailableException('Device service returned no device statistics data');
        }

        const device: DeviceStats['device'] = {
            total: source.devices.length,
            [DeviceState.AVAILABLE]: 0,
            [DeviceState.IN_USE]: 0,
            [DeviceState.BROKEN]: 0,
            [DeviceState.UNDER_MAINTENANCE]: 0,
            [DeviceState.AWAITING_PARTS]: 0,
            [DeviceState.TESTING]: 0,
            [DeviceState.AWAITING_DISPOSED]: 0,
            [DeviceState.DISPOSED]: 0,
        };
        const devicesById = new Map(
            source.devices.map(({ id, code }) => [id, { id, code }] as const),
        );
        const brokenCounts = new Map<number, number>();

        for (const item of source.devices) {
            device[item.state] += 1;
        }

        for (const transition of source.brokenTransitions) {
            brokenCounts.set(
                transition.device_id,
                (brokenCounts.get(transition.device_id) ?? 0) + 1,
            );
        }

        const topBrokenDevice = [...brokenCounts].map(([deviceId, brokenCount]) => {
            const reportedDevice = devicesById.get(deviceId);
            if (!reportedDevice) {
                throw new ServiceUnavailableException(
                    `Device service returned broken history for unknown device ${deviceId}`,
                );
            }
            return { device: reportedDevice, brokenCount };
        })
            .sort((a, b) => b.brokenCount - a.brokenCount
                || a.device.code.localeCompare(b.device.code))
            .slice(0, topLimit);

        return { device, topBrokenDevice };
    }

    async getTaskStats({ q, actor }: ReportTaskMsg): Promise<TaskStats> {
        const { me } = q;
        const canViewAll = actor.roleCode === Role.ADMIN || actor.roleCode === Role.MANAGER;
        const employeeId = me || !canViewAll ? actor.employeeId : undefined;
        const timeFilter = this.resolveTimeFilter(q);

        const source: TaskStatsSource = await this.requestFromService(
            'Maintenance', () => this.maintenanceClient.taskStats({ q: timeFilter, employeeId }),
        );

        if (!source || !Array.isArray(source.tasks)) {
            throw new ServiceUnavailableException('Maintenance service returned no task statistics data');
        }

        const task: TaskStats['task'] = {
            total: source.tasks.length,
            [TaskStage.TODO]: 0,
            [TaskStage.IN_PROGRESS]: 0,
            [TaskStage.DONE]: 0,
            [TaskStage.PASS]: 0,
            [TaskStage.FAIL]: 0,
            [TaskStage.CANCELLED]: 0,
        };
        
        for (const item of source.tasks) {
            task[item.stage] += 1;
        }

        return { task };
    }

    async getTicketStats({ q }: ReportTicketMsg): Promise<TicketStats> {
        const timeFilter = this.resolveTimeFilter(q);
        const source: TicketStatsSource = await this.requestFromService(
            'Maintenance', () => this.maintenanceClient.ticketStats({ q: timeFilter }),
        );

        if (!source || !Array.isArray(source.tickets)) {
            throw new ServiceUnavailableException('Maintenance service returned no ticket statistics data');
        }

        const emptyRow = (): TicketStats['ticket']['total'] => ({
            total: 0,
            low: 0,
            medium: 0,
            high: 0,
        });
        const ticket: TicketStats['ticket'] = {
            total: emptyRow(),
            confirmed: emptyRow(),
            resolved: emptyRow(),
        };

        for (const item of source.tickets) {
            ticket.total.total += 1;
            ticket.total[item.priority] += 1;

            if (item.is_confirmed) {
                ticket.confirmed.total += 1;
                ticket.confirmed[item.priority] += 1;
            }

            if (item.is_resolved) {
                ticket.resolved.total += 1;
                ticket.resolved[item.priority] += 1;
            }
        }

        return { ticket };
    }

    async getInventoryStats(msg: any) {
        // Implement logic to get inventory stats
    }
}