import { Controller } from "@nestjs/common";
import { MessagePattern, Payload } from "@nestjs/microservices";
import { NOTIFICATION_CMD } from "@app/shared";
import type {
    CreateNotificationMsg,
} from "@app/shared";
import { NotificationsService } from "./notifications.service";

@Controller()
export class NotificationsController {
    constructor(private readonly notifications: NotificationsService) {}

    @MessagePattern(NOTIFICATION_CMD.CREATE)
    create(@Payload() msg: CreateNotificationMsg) {
        return this.notifications.create(msg);
    }
}