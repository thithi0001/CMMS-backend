import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { 
    USAGE_ITEM_LIST_EVT,
    toLabel, Label,
    UsageItemListEventPayload,
} from '@app/shared';
import type { AuditDetail, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class UsageItemEventsConsumer {
    private readonly logger = new Logger(UsageItemEventsConsumer.name);

    constructor(
        private readonly auditsService: AuditsService
    ) { }

    @EventPattern(USAGE_ITEM_LIST_EVT.CREATED)
    async onListCreated(@Payload() event: EventEnvelope<UsageItemListEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'usage item list',
            action: 'create',
            entityType: 'usage_item_lists',
            entityId: event.data.listId,
            entityLabel: toLabel(Label.USAGE_ITEM, event.data.listId),
            summary: 'Tạo danh sách vật tư dùng cho công việc',
        };
        await this.auditsService.create(event, auditSource);
    }
    // @EventPattern(USAGE_ITEM_LIST_EVT.UPDATED)

    @EventPattern(USAGE_ITEM_LIST_EVT.BLOCKED)
    async onListBlocked(@Payload() event: EventEnvelope<UsageItemListEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'usage item list',
            action: 'block',
            entityType: 'usage_item_lists',
            entityId: event.data.listId,
            entityLabel: toLabel(Label.USAGE_ITEM, event.data.listId),
            summary: 'Chốt danh sách vật tư đã dùng cho công việc',
        };
        await this.auditsService.create(event, auditSource);
    }
}
