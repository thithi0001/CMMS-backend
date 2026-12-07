export interface OverviewResult {
  totalDevices: number;
  devicesByState: Record<string, number>;
  openRequests: number;
  totalTasks: number;
  tasksByStage: Record<string, number>;
}

export interface RequestsByStatusResult {
  pending: number;
  inProgress: number;
  resolved: number;
}

export interface ByMonthItem {
  month: number;
  count: number;
}

export interface ByEquipmentTypeItem {
  categoryId: number;
  categoryName: string;
  count: number;
}

export interface TopFaultyItem {
  deviceId: number;
  deviceCode: string;
  deviceModel?: string;
  categoryName?: string;
  ticketCount: number;
}

export interface TopTechnicianItem {
  employeeId: number;
  fullname?: string;
  passCount: number;
  failCount: number;
}

export interface JobsResult {
  totalAssignedTasks: number;
  tasksByStage: Record<string, number>;
  topPassTechnician: TopTechnicianItem | null;
  topFailTechnician: TopTechnicianItem | null;
  totalTickets: number;
  ticketsByPriority: Record<string, number>;
  ticketsByConfirmResolve: {
    confirmed: number;
    unconfirmed: number;
    resolved: number;
    unresolved: number;
  };
  topDeviceByTickets: TopFaultyItem | null;
}

export interface UsersResult {
  totalUsers: number;
  activeUsers: number;
  usersByRole: Record<string, number>;
}

export interface DevicesResult {
  totalDevices: number;
  devicesByState: Record<string, number>;
  importedDevices: number;
  topBrokenDevices: TopFaultyItem[];
}

export interface TopInventoryItem {
  itemId: number;
  itemName?: string | null;
  itemCode?: string;
  totalValue: number;
  totalQuantity: number;
}

export interface InventoryResult {
  totalUsedValue: number;
  totalImportedValue: number;
  topImportedItems: TopInventoryItem[];
  topUsedItems: TopInventoryItem[];
}