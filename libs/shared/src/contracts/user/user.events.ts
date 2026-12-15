import { Role } from "@app/shared/types/role";
import type { AuditChange } from "../audit/audit.events";

export interface UserEventPayload {
    userId: number;
    username: string;
    roleId: number;
}

export interface UserLoggedInPayload {
    userId: number;
    username: string;
}

export interface UserLoginFailedPayload {
    username: string;
    reason: 'USER_NOT_FOUND' | 'WRONG_PASSWORD' | 'INACTIVE';
}

export interface UserUpdatedPayload {
    userId: number;
    username: string;
    changes: AuditChange[];
}

export interface UserRoleChangedPayload {
    userId: number;
    username: string;
    oldRole: string;
    newRole: string;
}

export interface UserPasswordChangedPayload {
    userId: number;
    username: string;
}

export interface DepartmentEventPayload {
    departmentId: number;
    departmentCode: string;
    departmentName: string;
}

export interface EmployeeEventPayload {
    userId: number;
    employeeId: number;
    username: string;
    fullName: string;
    roleCode: Role;
    department: string;
    position: string;
    startDate: string;
    endDate?: string;
}

export interface ExpertiseEventPayload {
    userId?: number;
    expertiseId: number;
    expertiseCode?: string;
    assignedAt?: string;
    revokedAt?: string;
}