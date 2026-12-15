import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    EMPLOYEE_EVT,
    EmployeeEventPayload,
    stripTimeFromAuditChanges,
    AuditSeverity,
} from '@app/shared';
import type { AuditDetail, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class EmployeeEventsConsumer {
    private readonly logger = new Logger(EmployeeEventsConsumer.name);

    constructor(
        private readonly auditsService: AuditsService
    ) {}

    @EventPattern()
    async onEmployeeCreated(@Payload() event: EventEnvelope<EmployeeEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'employee',
            action: 'create',
            entityType: 'employees',
            entityId: event.data.userId,
            entityLabel: event.data.username,
            summary: 'Tạo hồ sơ nhân viên mới',
        };
        await this.auditsService.create(event, auditSource);
    }

    
}
