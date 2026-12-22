import {
    ConflictException, ForbiddenException, Injectable, NotFoundException
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import {
    CreateUserMsg, UpdateRoleMsg, UpdateUserMsg, SetUserActiveMsg,
    FindUserQueryDto, CreateUserDto,
    Paginated,
    UserStatsSource, UserView,
    Role,
    buildAuditChanges,
    myParseDate,
} from '@app/shared';
import { UserEventsPublisher } from '../../messaging/publishers/user-events.publisher';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { toUserView } from '../views.mapper';
import { TtlCache } from '../../common/ttl-cache';
import type { roles } from '../../prisma/generated/client';

const ROLE_CACHE_TTL_MS = 5 * 60_000;

@Injectable()
export class UsersService {
    private readonly roleCache = new TtlCache<roles>(ROLE_CACHE_TTL_MS);

    constructor(
        private readonly prisma: PrismaService,
        private readonly events: UserEventsPublisher,
        private readonly config: ConfigService,
    ) {}

    // === Nội bộ ===
    findUserByUserName(username: string) {
        return this.prisma.users.findUnique({
            where: { username },
            include: { roles: true },
        });
    }

    findUserByEmail(email: string) {
        return this.prisma.users.findUnique({
            where: { email },
            include: { roles: true },
        });
    }

    findUserById(id: number) {
        return this.prisma.users.findUnique({
            where: { id },
            include: { roles: true },
        });
    }

    async resolveRole(roleCode: Role) {
        const cached = this.roleCache.get(roleCode);
        if (cached) return cached;

        const role = await this.prisma.roles.findUnique({ where: { code: roleCode }});
        if (!role) throw new NotFoundException('Role not found');
        this.roleCache.set(roleCode, role);
        return role;
    }

    setPassword(id: number, hashedPassword: string) {
        return this.prisma.users.update({
            where: { id },
            data: { hashed_password: hashedPassword }
        });
    }

    async createUser(dto: CreateUserDto): Promise<UserView> {
        const username = dto.username.toLowerCase();
        const email = dto.email.toLowerCase();

        const existed = await this.prisma.users.findFirst({
            where: { OR: [
                { username },
                { email },
            ]},
            select: {
                username: true,
                email: true,
            },
        });
        if (existed) {
            if (existed.username === username) throw new ConflictException('Username existed');
            if (existed.email === email) throw new ConflictException('Email has been used');
        }

        const defaultPassword = this.config.getOrThrow<string>('DEFAULT_PASSWORD');
        if (!defaultPassword) {
            throw new Error('DEFAULT_PASSWORD must be configured');
        }
        const role = await this.resolveRole(dto.roleCode);
        const user = await this.prisma.users.create({
            data: {
                username,
                hashed_password: await bcrypt.hash(defaultPassword, 12),
                email,
                role_id: role.id,
                fullname: dto.fullname,
                dob: new Date(dto.dob),
                phone: dto.phone,
            },
            include: { roles: true },
        });

        return toUserView(user);
    }

    // === RPC ===
    async create({ dto, actor }: CreateUserMsg): Promise<UserView> {
        const user = await this.createUser(dto);
        this.events.created(user, actor);
        return user;
    }

    async findAll(q: FindUserQueryDto): Promise<Paginated<UserView>> {
        const page = q.page ?? 1;
        const limit = q.limit ?? 20;
        const role = q.roleCode ? await this.resolveRole(q.roleCode) : undefined;
        const where: Prisma.usersWhereInput = {
            ...(role && { role_id: role.id }),
            ...(q.search && {
                OR: [
                    { username: { startsWith: q.search, mode: 'insensitive' }},
                    { fullname: { contains: q.search, mode: 'insensitive' }},
                    { email: { contains: q.search, mode: 'insensitive' }},
                ],
            }),
        };

        const [users, total] = await this.prisma.$transaction([
            this.prisma.users.findMany({
                where,
                include: { roles: true },
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { username: 'asc' },
            }),
            this.prisma.users.count({ where }),
        ]);

        return { 
            items: users.map(toUserView), 
            total, page, limit 
        };
    }

    async findById(id: number): Promise<UserView> {
        const user = await this.findUserById(id);
        if (!user) throw new NotFoundException('User not found');
        return toUserView(user);
    }

    async update({ id, data, actor }: UpdateUserMsg): Promise<UserView> {
        const current = await this.findUserById(id);
        if (!current) throw new NotFoundException('User not found');
        if (actor.sub !== current.id)
            throw new ForbiddenException("You can only update your data");

        const patch = {
            fullname: data.fullname,
            phone: data.phone,
            dob: myParseDate(data.dob, 'date of birth'),
        };
        const changes = buildAuditChanges(current, patch);
        if (!changes.length) return toUserView(current);

        const updated = await this.prisma.users.update({
            where: { id: current.id },
            data: patch,
            include: { roles: true },
        });
        const view = toUserView(updated);
        this.events.updated(view, changes, actor);
        return view;
    }

    async updateRole({ id, roleCode, actor }: UpdateRoleMsg): Promise<UserView> {
        if (actor.roleCode !== Role.ADMIN)
            throw new ForbiddenException('ADMIN only');
        if (actor.sub === id)
            throw new ForbiddenException('Cannot change your own role');

        const current = await this.findById(id);
        const role = await this.resolveRole(roleCode);

        const user = await this.prisma.users.update({
            where: { id },
            data: { role_id: role.id },
            include: { roles: true },
        });

        const view = toUserView(user);
        if (current.role.id !== role.id)
            this.events.roleChanged(view, current.role.code, role.code, actor);
        return view;
    }

    async deactivate({ id, actor }: SetUserActiveMsg): Promise<UserView> {
        if (actor.roleCode !== Role.ADMIN)
            throw new ForbiddenException('ADMIN only');
        if (actor.sub === id)
            throw new ForbiddenException('Cannot deactivate yourself');

        return this.setActive({ id, actor }, false);
    }

    async activate({ id, actor }: SetUserActiveMsg): Promise<UserView> {
        if (actor.roleCode !== Role.ADMIN)
            throw new ForbiddenException('ADMIN only');

        return this.setActive({ id, actor }, true);
    }

    private async setActive(
        { id, actor }: SetUserActiveMsg,
        isActive: boolean,
    ): Promise<UserView> {
        const user = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM users 
                WHERE id = ${id}
                FOR UPDATE
            `;
            const current = await tx.users.findUnique({
                where: { id },
                include: { roles: true },
            });
            if (!current) throw new NotFoundException('User not found');
            if (current.is_active === isActive) return { user: current, changed: false };

            return {
                user: await tx.users.update({
                    where: { id },
                    data: { is_active: isActive },
                    include: { roles: true },
                }),
                changed: true,
            };
        });

        const view = toUserView(user.user);
        if (user.changed) {
            if (isActive) this.events.activated(view, actor);
            else this.events.deactivated(view, actor);
        }
        return view;
    }

    // async checkLoginAttempts(id: number) {
    //     const user = await this.findUserById(id);
    //     if (!user || !user.is_active) return;
        
    //     if (user.failed_attempts < 5) {
    //         // nếu failed < 5 thì increase
    //         return this.prisma.users.update({
    //             where: { id },
    //             data: { failed_attempts: { increment: 1 }},
    //         });
    //     } else {
    //         // nếu failed >= 5 thì this.deactivate rồi thêm thiết bị vào danh sách đen
    //         addToBlackList();
    //         return this.prisma.users.update({
    //             where: { id },
    //             data: { is_active: false },
    //         });
    //     }
    // }

    async stats(): Promise<UserStatsSource> {
        const [users, roles] = await Promise.all([
            this.prisma.users.findMany({
                select: {
                    is_active: true,
                    roles: { select: { code: true } },
                },
            }),
            this.prisma.roles.findMany({
                select: { code: true },
            }),
        ]);
        return { users, roles };
    }
}
