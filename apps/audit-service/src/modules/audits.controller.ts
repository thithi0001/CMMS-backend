import { Controller } from "@nestjs/common";
import { MessagePattern, Payload } from "@nestjs/microservices";
import { 
    AUDIT_CMD
} from '@app/shared';
import type { CreateAuditMsg, FindAuditMsg } from '@app/shared';
import { AuditsService } from "./audits.service";

@Controller()
export class AuditsController {
    constructor(private readonly audits: AuditsService) {}

    // @MessagePattern(AUDIT_CMD.CREATE)
    // create(@Payload() msg: CreateAuditMsg) {
    //     return this.audits.create(msg);
    // }

    @MessagePattern(AUDIT_CMD.FIND_ALL)
    findAll(@Payload() msg: FindAuditMsg) {
        return this.audits.findAll(msg);
    }

}