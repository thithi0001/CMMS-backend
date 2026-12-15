import { JsonValue } from "../device";
import { AuditSeverity } from "./audit.enums";

export interface AuditView {
    id: number;
    source: string; // tên service phát sự kiện: user-service, device-service, ...
    // eventType: string; // loại sự kiện: evt.user.created, evt.device.updated, ...
    summary: string; // tóm tắt cho admin đọc: Tạo user mới với mã nhân viên nv2026
    severity: AuditSeverity; 
    occurredAt: string;
    module: string; // tên module: user, task, ticket, ... 
    action: string; // create, update, delete, ...: thao tác 
    entity?: {
        type: string | null; // tên table: devices  
        id: number | null;
        label: string | null; // nhãn cho dễ tìm: DEV-LT-001
    } | null;
    payload: JsonValue;
    changes?: any;
    actor?: {
        id: number | null;
        employeeId: number | null;
        code: string | null;
        role: string | null;
    } | null;
}