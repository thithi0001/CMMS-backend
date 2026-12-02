import {
    ConflictException, ForbiddenException, Injectable, NotFoundException
} from '@nestjs/common';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditView, CreateAuditMsg, FindAuditMsg, Paginated } from '@app/shared';

@Injectable()
export class AuditsService {
    constructor(
        private readonly prisma: PrismaService,
    ) {}

    async create({ dto }: CreateAuditMsg): Promise<AuditView> {

    }

    async findAll({ q, actor }: FindAuditMsg): Promise<Paginated<AuditView>> {

    }
}
