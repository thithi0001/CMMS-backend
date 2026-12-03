import { JwtPayload } from "@app/shared/types/jwt-payload";
import { CreateNotificationDto, FindNotificationQueryDto } from "./notification.dto";

export interface CreateNotificationMsg { dto: CreateNotificationDto, actor: JwtPayload }
export interface FindNotificationMsg { q: FindNotificationQueryDto, actor: JwtPayload }
export interface NotificationActionMsg { id: number, actor: JwtPayload }
export interface FindOneNotificationMsg extends NotificationActionMsg {}
