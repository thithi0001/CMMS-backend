import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import {
  DEVICE_CMD,
  TASK_CMD,
  TICKET_CMD,
  ASSIGNEE_CMD,
  EMPLOYEE_CMD,
  USER_CMD,
  BATCH_CMD,
  ITEM_CMD,
  USAGE_ITEM_LIST_CMD
} from '@app/shared';
import type {
  ByMonthItem,
  DeviceView,
  JwtPayload,
  Paginated,
  ReportByMonthMsg,
  ReportByStatusMsg,
  ReportOverviewMsg,
  RequestsByStatusResult,
  ByEquipmentTypeItem,
  TopFaultyItem,
  ReportByEquipmentTypeMsg,
  ReportTopFaultyMsg,
  ReportUsersMsg,
  ReportDevicesMsg,
  OverviewResult,
  AssigneeView,
  EmployeeView,
  UserView,
  UsersResult,
  JobsResult,
  DevicesResult,
  ReportJobsMsg,
  TopTechnicianItem,
  BatchView,
  UsageItemView,
  InventoryResult,
  ReportInventoryMsg,
  TopInventoryItem,
  TaskView,
  TicketView,
} from '@app/shared';
import { BusService } from './messaging/bus.service';


@Injectable()
export class ReportsService {
  constructor(private readonly bus: BusService) { }

  // Sửa ngày 07/12/2026 — lỗi 503 khi test overview: bản trước gửi
  // { q, actor } cho TẤT CẢ service, nhưng Device-service (và User,
  // Item) nhận query TRẦN, không nhận { q, actor }. Device-service còn
  // dùng ValidationPipe với forbidNonWhitelisted: true, nên 2 trường
  // q và actor bị chặn ngay với lỗi 400, report-service đổi thành 503
  // trong 209ms chứ không phải timeout 10 giây.
  // Vì vậy phải chia 2 hàm lấy danh sách:
  // - fetchAllRaw: cho Device / User / Item — gửi query trần.
  // - fetchAllWithActor: cho Task / Ticket / Batch — gửi { q, actor }.
  // Lấy toàn bộ danh sách thô, lặp từng trang vì mỗi trang tối đa 100 dòng.
  private async fetchAllRaw<T>(
    pattern: string,
    q: Record<string, unknown>,
  ): Promise<T[]> {
    const all: T[] = [];
    let page = 1;
    for (; ;) {
      const res = await this.bus.send<Paginated<T>, Record<string, unknown>>(
        pattern,
        { ...q, page, limit: 100 },
      );
      all.push(...res.items);
      if (all.length >= res.total || res.items.length < 100) break;
      page += 1;
    }
    return all;
  }

  private async fetchAllWithActor<T>(
    pattern: string,
    q: Record<string, unknown>,
    actor: JwtPayload,
  ): Promise<T[]> {
    const all: T[] = [];
    let page = 1;
    for (; ;) {
      const res = await this.bus.send<Paginated<T>, { q: Record<string, unknown>; actor: JwtPayload }>(
        pattern,
        { q: { ...q, page, limit: 100 }, actor },
      );
      all.push(...res.items);
      if (all.length >= res.total || res.items.length < 100) break;
      page += 1;
    }
    return all;
  }

  // Ticket-service luôn lọc theo isConfirmed và isResolved, mặc định
  // cả hai đều là false, và lọc theo người hiện tại khi me=true.
  // Muốn đếm đủ 3 trạng thái phải gọi riêng 3 lần với me: false,
  // rồi gộp lại. Gọi 1 lần với {} chỉ đếm được ticket chưa xác nhận
  // và chưa xử lý, thiếu ticket đang làm và đã xử lý xong.
  private async fetchAllTickets(actor: JwtPayload): Promise<TicketView[]> {
    const [pending, inProgress, resolved] = await Promise.all([
      this.fetchAllWithActor<TicketView>(
        TICKET_CMD.FIND_ALL,
        { isConfirmed: false, isResolved: false, me: false },
        actor,
      ),
      this.fetchAllWithActor<TicketView>(
        TICKET_CMD.FIND_ALL,
        { isConfirmed: true, isResolved: false, me: false },
        actor,
      ),
      this.fetchAllWithActor<TicketView>(
        TICKET_CMD.FIND_ALL,
        { isConfirmed: true, isResolved: true, me: false },
        actor,
      ),
    ]);
    const byId = new Map<number, TicketView>();
    for (const t of [...pending, ...inProgress, ...resolved]) byId.set(t.id, t);
    return [...byId.values()];
  }

  private countBy<T>(items: T[], key: (item: T) => string): Record<string, number> {
    const out: Record<string, number> = {};
    for (const item of items) {
      const k = key(item);
      out[k] = (out[k] ?? 0) + 1;
    }
    return out;
  }

  async getOverview(msg: ReportOverviewMsg): Promise<OverviewResult> {
    const { actor } = msg;

    let devices: DeviceView[];
    let tasks: TaskView[];
    let openTickets: TicketView[];

    try {
      // Device nhận query trần, không có { q, actor }.
      devices = await this.fetchAllRaw<DeviceView>(DEVICE_CMD.FIND_ALL, {});
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu thiết bị: Device-service không phản hồi',
        { cause: error },
      );
    }

    try {
      // Task mặc định me: true nên chỉ đếm task của người gọi.
      // Report cần đếm tất cả task nên phải gửi me: false.
      tasks = await this.fetchAllWithActor<TaskView>(
        TASK_CMD.FIND_ALL,
        { me: false },
        actor,
      );
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu công việc: Maintenance-service không phản hồi',
        { cause: error },
      );
    }

    try {
      const allTickets = await this.fetchAllTickets(actor);
      openTickets = allTickets.filter((t) => !t.isResolved);
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu yêu cầu: Maintenance-service không phản hồi',
        { cause: error },
      );
    }

    return {
      totalDevices: devices.length,
      devicesByState: this.countBy(devices, (d) => d.state),
      openRequests: openTickets.length,
      totalTasks: tasks.length,
      tasksByStage: this.countBy(tasks, (t) => t.stage),
    };
  }

  async getRequestsByStatus(msg: ReportByStatusMsg): Promise<RequestsByStatusResult> {
    const { actor } = msg;

    let tickets: TicketView[];
    try {
      tickets = await this.fetchAllTickets(actor);
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu yêu cầu: Maintenance-service không phản hồi',
        { cause: error },
      );
    }

    return {
      pending: tickets.filter((t) => !t.isConfirmed).length,
      inProgress: tickets.filter((t) => t.isConfirmed && !t.isResolved).length,
      resolved: tickets.filter((t) => t.isResolved).length,
    };
  }

  async getRequestsByMonth(msg: ReportByMonthMsg): Promise<ByMonthItem[]> {
    const { actor, q } = msg;
    const year = Number(q?.year ?? new Date().getFullYear());

    let tickets: TicketView[];
    try {
      tickets = await this.fetchAllTickets(actor);
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu yêu cầu: Maintenance-service không phản hồi',
        { cause: error },
      );
    }

    const counts = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, count: 0 }));
    for (const t of tickets) {
      // TicketView.createdAt là string | undefined, TypeScript không
      // cho new Date(undefined). Bỏ qua ticket không có ngày tạo.
      if (!t.createdAt) continue;
      const d = new Date(t.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      if (d.getFullYear() === year) counts[d.getMonth()].count += 1;
    }
    return counts;
  }

  async getRequestsByEquipmentType(
    msg: ReportByEquipmentTypeMsg,
  ): Promise<ByEquipmentTypeItem[]> {
    const { actor } = msg;

    let devices: DeviceView[];
    let tickets: TicketView[];
    try {
      devices = await this.fetchAllRaw<DeviceView>(DEVICE_CMD.FIND_ALL, {});
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu thiết bị: Device-service không phản hồi',
        { cause: error },
      );
    }
    try {
      tickets = await this.fetchAllTickets(actor);
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu yêu cầu: Maintenance-service không phản hồi',
        { cause: error },
      );
    }

    // Ticket chỉ có deviceId, loại thiết bị lấy từ DeviceView.category.
    const deviceById = new Map(devices.map((d) => [d.id, d]));
    const counts = new Map<number, ByEquipmentTypeItem>();
    for (const d of devices) {
      counts.set(d.category.id, {
        categoryId: d.category.id,
        categoryName: d.category.name,
        count: 0,
      });
    }
    for (const t of tickets) {
      const device = deviceById.get(t.deviceId);
      if (!device) continue;
      const row = counts.get(device.category.id);
      if (row) row.count += 1;
    }
    return [...counts.values()].sort((a, b) => b.count - a.count);
  }

  async getTopFaultyEquipment(
    msg: ReportTopFaultyMsg,
  ): Promise<TopFaultyItem[]> {
    const { actor, q } = msg;
    const limit = q?.limit ?? 10;

    let devices: DeviceView[];
    let tickets: TicketView[];
    try {
      devices = await this.fetchAllRaw<DeviceView>(DEVICE_CMD.FIND_ALL, {});
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu thiết bị: Device-service không phản hồi',
        { cause: error },
      );
    }
    try {
      tickets = await this.fetchAllTickets(actor);
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu yêu cầu: Maintenance-service không phản hồi',
        { cause: error },
      );
    }

    const deviceById = new Map(devices.map((d) => [d.id, d]));
    const counts = new Map<number, number>();
    for (const t of tickets) {
      counts.set(t.deviceId, (counts.get(t.deviceId) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([deviceId, ticketCount]) => {
        const device = deviceById.get(deviceId);
        return {
          deviceId,
          deviceCode: device?.code ?? String(deviceId),
          deviceModel: device?.model,
          categoryName: device?.category.name,
          ticketCount,
        };
      });
  }
  private inPeriod(createdAt: string | undefined, from?: string, to?: string): boolean {
    if (!createdAt) return false;
    const d = createdAt.slice(0, 10);
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  }

  async getJobs(msg: ReportJobsMsg): Promise<JobsResult> {
    const { actor, q } = msg;
    const from = q?.from;
    const to = q?.to;

    let tasks: TaskView[];
    let tickets: TicketView[];
    let assignees: AssigneeView[];
    let devices: DeviceView[];
    let employees: EmployeeView[];
    let users: UserView[];
    try {
      tasks = await this.fetchAllWithActor<TaskView>(
        TASK_CMD.FIND_ALL,
        { me: false },
        actor,
      );
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu công việc: Maintenance-service không phản hồi',
        { cause: error },
      );
    }
    try {
      tickets = await this.fetchAllTickets(actor);
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu yêu cầu: Maintenance-service không phản hồi',
        { cause: error },
      );
    }
    try {
      assignees = await this.fetchAllWithActor<AssigneeView>(
        ASSIGNEE_CMD.FIND_ALL,
        {},
        actor,
      );
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu người nhận task: Maintenance-service không phản hồi',
        { cause: error },
      );
    }
    try {
      devices = await this.fetchAllRaw<DeviceView>(DEVICE_CMD.FIND_ALL, {});
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu thiết bị: Device-service không phản hồi',
        { cause: error },
      );
    }
    try {
      employees = await this.fetchAllRaw<EmployeeView>(EMPLOYEE_CMD.FIND_ALL, {});
      users = await this.fetchAllRaw<UserView>(USER_CMD.FIND_ALL, {});
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu nhân viên: User-service không phản hồi',
        { cause: error },
      );
    }

    const tasksInPeriod = tasks.filter((t) => this.inPeriod(t.createdAt, from, to));
    const ticketsInPeriod = tickets.filter((t) => this.inPeriod(t.createdAt, from, to));

    const assignedTaskIds = new Set(assignees.map((a) => a.taskId));
    const totalAssignedTasks = tasksInPeriod.filter((t) =>
      assignedTaskIds.has(t.id),
    ).length;

    const tasksByStage = this.countBy(tasksInPeriod, (t) => t.stage);

    const userById = new Map(users.map((u) => [u.id, u]));
    const employeeById = new Map(employees.map((e) => [e.id, e]));
    const fullnameOf = (employeeId: number): string | undefined => {
      const employee = employeeById.get(employeeId);
      if (!employee) return undefined;
      return userById.get(employee.userId)?.fullname;
    };

    const taskById = new Map(tasksInPeriod.map((t) => [t.id, t]));
    const countByEmployee = (stage: 'pass' | 'fail'): TopTechnicianItem | null => {
      const counts = new Map<number, number>();
      for (const a of assignees) {
        const task = taskById.get(a.taskId);
        if (!task || task.stage !== stage) continue;
        counts.set(a.assigneeId, (counts.get(a.assigneeId) ?? 0) + 1);
      }
      if (counts.size === 0) return null;
      const [employeeId, count] = [...counts.entries()].sort(
        (x, y) => y[1] - x[1] || x[0] - y[0],
      )[0];
      return {
        employeeId,
        fullname: fullnameOf(employeeId),
        passCount: stage === 'pass' ? count : 0,
        failCount: stage === 'fail' ? count : 0,
      };
    };

    const deviceById = new Map(devices.map((d) => [d.id, d]));
    const ticketCountByDevice = new Map<number, number>();
    for (const t of ticketsInPeriod) {
      ticketCountByDevice.set(t.deviceId, (ticketCountByDevice.get(t.deviceId) ?? 0) + 1);
    }
    const topDeviceEntry = [...ticketCountByDevice.entries()].sort(
      (a, b) => b[1] - a[1],
    )[0];
    const topDevice = topDeviceEntry
      ? (() => {
        const device = deviceById.get(topDeviceEntry[0]);
        return {
          deviceId: topDeviceEntry[0],
          deviceCode: device?.code ?? String(topDeviceEntry[0]),
          deviceModel: device?.model,
          categoryName: device?.category.name,
          ticketCount: topDeviceEntry[1],
        };
      })()
      : null;

    return {
      totalAssignedTasks,
      tasksByStage,
      topPassTechnician: countByEmployee('pass'),
      topFailTechnician: countByEmployee('fail'),
      totalTickets: ticketsInPeriod.length,
      ticketsByPriority: this.countBy(ticketsInPeriod, (t) => t.priority),
      ticketsByConfirmResolve: {
        confirmed: ticketsInPeriod.filter((t) => t.isConfirmed).length,
        unconfirmed: ticketsInPeriod.filter((t) => !t.isConfirmed).length,
        resolved: ticketsInPeriod.filter((t) => t.isResolved).length,
        unresolved: ticketsInPeriod.filter((t) => !t.isResolved).length,
      },
      topDeviceByTickets: topDevice,
    };
  }
  async getUsers(msg: ReportUsersMsg): Promise<UsersResult> {
    // User-service nhận query trần, không cần actor, nhưng vẫn nhận
    // msg để đồng nhất với các API khác. Không dùng USER_CMD.STATS
    // vì chưa chắc handler đó đã tính đúng — Report tự đếm từ danh
    // sách thô, theo đúng quy tắc Thi chốt.
    void msg;

    let users: UserView[];
    try {
      users = await this.fetchAllRaw<UserView>(USER_CMD.FIND_ALL, {});
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu người dùng: User-service không phản hồi',
        { cause: error },
      );
    }

    return {
      totalUsers: users.length,
      activeUsers: users.filter((u) => u.isActive).length,
      usersByRole: this.countBy(users, (u) => u.role?.code ?? 'UNKNOWN'),
    };
  }

  async getDevices(msg: ReportDevicesMsg): Promise<DevicesResult> {
    const { actor, q } = msg;
    const from = q?.from;
    const to = q?.to;

    let devices: DeviceView[];
    let tickets: TicketView[];
    try {
      devices = await this.fetchAllRaw<DeviceView>(DEVICE_CMD.FIND_ALL, {});
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu thiết bị: Device-service không phản hồi',
        { cause: error },
      );
    }
    try {
      tickets = await this.fetchAllTickets(actor);
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu yêu cầu: Maintenance-service không phản hồi',
        { cause: error },
      );
    }

    // Không truyền from/to thì tính tất cả, kể cả thiết bị không có
    // createdAt. Có truyền thì mới lọc theo khoảng thời gian.
    const inRange = (date: string | undefined): boolean => {
      if (!from && !to) return true;
      return this.inPeriod(date, from, to);
    };

    const devicesInPeriod = devices.filter((d) => inRange(d.createdAt));
    const ticketsInPeriod = tickets.filter((t) => inRange(t.createdAt));

    const deviceById = new Map(devices.map((d) => [d.id, d]));
    const ticketCountByDevice = new Map<number, number>();
    for (const t of ticketsInPeriod) {
      ticketCountByDevice.set(t.deviceId, (ticketCountByDevice.get(t.deviceId) ?? 0) + 1);
    }
    const topBrokenDevices: TopFaultyItem[] = [...ticketCountByDevice.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([deviceId, ticketCount]) => {
        const device = deviceById.get(deviceId);
        return {
          deviceId,
          deviceCode: device?.code ?? String(deviceId),
          deviceModel: device?.model,
          categoryName: device?.category.name,
          ticketCount,
        };
      });

    return {
      totalDevices: devicesInPeriod.length,
      devicesByState: this.countBy(devicesInPeriod, (d) => d.state),
      importedDevices: devicesInPeriod.filter((d) =>
        inRange(d.purchaseDate ?? d.createdAt),
      ).length,
      topBrokenDevices,
    };
  }

  async getInventory(msg: ReportInventoryMsg): Promise<InventoryResult> {
    const { actor, q } = msg;
    const from = q?.from;
    const to = q?.to;

    let batches: BatchView[];
    let usages: UsageItemView[];
    try {
      batches = await this.fetchAllWithActor<BatchView>(
        BATCH_CMD.FIND_ALL,
        {},
        actor,
      );
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu lô hàng: Inventory-service không phản hồi',
        { cause: error },
      );
    }
    try {
      usages = await this.fetchAllRaw<UsageItemView>(
        USAGE_ITEM_LIST_CMD.FIND_ALL,
        {},
      );
    } catch (error) {
      throw new ServiceUnavailableException(
        'Không thể lấy số liệu vật tư đã dùng: Inventory-service không phản hồi',
        { cause: error },
      );
    }

    const inRange = (date: string | undefined): boolean => {
      if (!from && !to) return true;
      return this.inPeriod(date, from, to);
    };

    const batchesInPeriod = batches.filter((b) => inRange(b.importDate));
    const usagesInPeriod = usages.filter((u) => inRange(u.createdAt));

    const batchById = new Map(batches.map((b) => [b.id, b]));
    const batchValue = (b: BatchView): number => {
      const total = Number(b.totalPrice);
      if (!Number.isNaN(total) && b.totalPrice !== undefined && b.totalPrice !== '') return total;
      const unit = Number(b.unitPrice ?? '');
      return Number.isNaN(unit) ? 0 : unit * b.quantity;
    };

    const totalImportedValue = batchesInPeriod.reduce(
      (sum, b) => sum + batchValue(b),
      0,
    );

    const importedByItem = new Map<number, TopInventoryItem>();
    for (const b of batchesInPeriod) {
      const row = importedByItem.get(b.item.id) ?? {
        itemId: b.item.id,
        itemName: b.item.name,
        itemCode: b.item.code,
        totalValue: 0,
        totalQuantity: 0,
      };
      row.totalValue += batchValue(b);
      row.totalQuantity += b.quantity;
      importedByItem.set(b.item.id, row);
    }

    let totalUsedValue = 0;
    const usedByItem = new Map<number, TopInventoryItem>();
    for (const u of usagesInPeriod) {
      for (const d of u.details) {
        const used = d.used ?? 0;
        if (used === 0) continue;
        const batch = batchById.get(d.batchId);
        const unit = Number(batch?.unitPrice ?? '');
        const value = Number.isNaN(unit) ? 0 : unit * used;
        totalUsedValue += value;
        const row = usedByItem.get(d.itemId) ?? {
          itemId: d.itemId,
          itemName: d.name,
          itemCode: d.code,
          totalValue: 0,
          totalQuantity: 0,
        };
        row.totalValue += value;
        row.totalQuantity += used;
        usedByItem.set(d.itemId, row);
      }
    }

    const top = (m: Map<number, TopInventoryItem>, key: 'totalValue' | 'totalQuantity') =>
      [...m.values()].sort((a, b) => b[key] - a[key]).slice(0, 10);

    return {
      totalUsedValue,
      totalImportedValue,
      topImportedItems: top(importedByItem, 'totalValue'),
      topUsedItems: top(usedByItem, 'totalQuantity'),
    };
  }
}