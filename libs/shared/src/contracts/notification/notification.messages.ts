import { JwtPayload } from "@app/shared/types/jwt-payload";
import { CreateNotificationDto } from "./notification.dto";

export interface CreateNotificationMsg { dto: CreateNotificationDto, actor: JwtPayload }
