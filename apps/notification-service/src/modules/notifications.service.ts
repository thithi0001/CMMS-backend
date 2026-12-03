import {
    BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException
} from '@nestjs/common';
import { 
    Role, Paginated,
    CreateNotificationMsg,
    NotificationView, 
} from '@app/shared';
import { Prisma } from '../prisma/generated/client';
import { PrismaService } from '../prisma/prisma.service';
import { toNotificationView } from './views.mapper';

@Injectable()
export class NotificationsService {
    constructor(
        private readonly prisma: PrismaService,
    ) {}

    async create({ dto, actor }: CreateNotificationMsg): Promise<NotificationView> {
        
    }
}