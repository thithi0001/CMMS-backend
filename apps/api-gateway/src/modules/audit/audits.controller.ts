import { Controller, Get, Query } from "@nestjs/common";
import { BusService } from "../../bus/bus.service";
import { Roles } from "../../common/decorators/roles.decorator";
import { 
    AuditView, 
    FindAuditQueryDto, 
    Paginated, 
    AUDIT_CMD,
    Role 
} from "@app/shared";
import type {
    FindAuditMsg,
    JwtPayload, 
} from '@app/shared';
import { CurrentUser } from "../../common/decorators/current-user.decorator";

@Controller('audits')
export class AuditsController {
    constructor(
        private readonly bus: BusService
    ) {}

    @Roles(Role.ADMIN)
    @Get()
    findAll(
        @Query() query: FindAuditQueryDto,
        @CurrentUser() actor: JwtPayload,
    ) {
        return this.bus.send<Paginated<AuditView>, FindAuditMsg>(
            AUDIT_CMD.FIND_ALL, {
                q: query, actor,
            }
        );
    }
}