import { Controller, Logger } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import {
    REQUIRE_ITEM_EVT,
    toLabel, Label,
    RequireItemEventPayload,
} from '@app/shared';
import type { AuditDetail, EventEnvelope } from '@app/shared';
import { AuditsService } from "../../../modules/audits.service";

@Controller()
export class RequireItemEventsConsumer {
    private readonly logger = new Logger(RequireItemEventsConsumer.name);

    constructor(
        private readonly auditsService: AuditsService
    ) { }

    @EventPattern(REQUIRE_ITEM_EVT.CREATED)
    async onRequireCreated(@Payload() event: EventEnvelope<RequireItemEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'require item',
            action: 'create',
            entityType: 'require_items',
            entityId: event.data.requireId,
            entityLabel: toLabel(Label.REQUIRE_ITEM, event.data.requireId),
            summary: 'Tạo yêu cầu cung cấp vật tư',
        };
        await this.auditsService.create(event, auditSource);
    }

    // @EventPattern(REQUIRE_ITEM_EVT.UPDATED)
    
    @EventPattern(REQUIRE_ITEM_EVT.DELETED)
    async onRequireDeleted(@Payload() event: EventEnvelope<RequireItemEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'require item',
            action: 'delete',
            entityType: 'require_items',
            entityId: event.data.requireId,
            entityLabel: toLabel(Label.REQUIRE_ITEM, event.data.requireId),
            summary: 'Xóa yêu cầu cung cấp vật tư',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(REQUIRE_ITEM_EVT.CONFIRMED)
    async onRequireConfirmed(@Payload() event: EventEnvelope<RequireItemEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'require item',
            action: 'confirm',
            entityType: 'require_items',
            entityId: event.data.requireId,
            entityLabel: toLabel(Label.REQUIRE_ITEM, event.data.requireId),
            summary: 'Phê duyệt yêu cầu cung cấp vật tư',
        };
        await this.auditsService.create(event, auditSource);
    }

    @EventPattern(REQUIRE_ITEM_EVT.FULFILLED)
    async onRequireFulfilled(@Payload() event: EventEnvelope<RequireItemEventPayload>) {
        const auditSource: AuditDetail = {
            module: 'require item',
            action: 'fulfill',
            entityType: 'require_items',
            entityId: event.data.requireId,
            entityLabel: toLabel(Label.REQUIRE_ITEM, event.data.requireId),
            summary: 'Xác nhận đã đáp ứng yêu cầu cung cấp vật tư',
        };
        await this.auditsService.create(event, auditSource);
    }
}
