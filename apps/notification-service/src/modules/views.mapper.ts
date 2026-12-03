import { NotificationView } from "@app/shared";
import type {
    Prisma, 
} from '../prisma/generated/client';

export function toNotificationView(n: ): NotificationView {
    return {
        id: n.id,

    };
}