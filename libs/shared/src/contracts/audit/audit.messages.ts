import { JwtPayload } from "@app/shared/types/jwt-payload";
import { CreateAuditDto, FindAuditQueryDto } from "./audit.dto";

export interface CreateAuditMsg { dto: CreateAuditDto };
export interface FindAuditMsg { q: FindAuditQueryDto, actor: JwtPayload };


