import { JwtPayload } from "@app/shared/types/jwt-payload";
import { FindAuditQueryDto } from "./audit.dto";

export interface FindAuditMsg { q: FindAuditQueryDto, actor: JwtPayload };


