import {
    ConflictException, ForbiddenException, Injectable, NotFoundException, BadRequestException
} from "@nestjs/common";
import { 
    CreateExpertiseDto, 
    CreateExpertiseMsg, AssignExpertiseMsg,
    ExpertiseView, UserView,
    Role,
    FindExpertiseQueryDto,
    Paginated,
} from '@app/shared';
import { ExpertiseEventsPublisher } from '../../messaging/publishers/expertise-events.publisher';
import { Prisma } from "../../prisma/generated/client";
import { PrismaService } from "../../prisma/prisma.service";
import { UsersService } from "../users/users.service";
import { toAssignExpertiseView, toExpertiseView } from "../views.mapper";

@Injectable()
export class ExpertisesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly usersService: UsersService,
        private readonly events: ExpertiseEventsPublisher,
    ) {}
    
    // === Nội bộ ===
    findExpertiseById(id: number) {
        return this.prisma.expertises.findUnique({
            where: { id },
        });
    }

    findExpertisesByUserId(userId: number) {
        return this.prisma.expertises.findMany({
            where: {
                technician_expertise: { some: { user_id: userId }},
            },
        });
    }

    async createExpertise(dto: CreateExpertiseDto): Promise<ExpertiseView> {
        if (await this.prisma.expertises.findUnique({ where: { code: dto.code }, select: { id: true }}))
            throw new ConflictException('Expertise code already exists')
        
        const expertise = await this.prisma.expertises.create({
            data: {
                name: dto.name,
                code: dto.code,
                description: dto.description,
            },
        });

        return toExpertiseView(expertise);
    }

    // === RPC ===
    async findById(id: number): Promise<ExpertiseView> {
        const expertise = await this.findExpertiseById(id);
        if (!expertise)
            throw new NotFoundException('Expertise not found');
        return toExpertiseView(expertise);
    }

    async findByUserId(q: FindExpertiseQueryDto): Promise<Paginated<ExpertiseView>> {
        const {
            page = 1,
            limit = 20,
        } = q;
        if (!q.userId) throw new BadRequestException('User id missing');
        const where: Prisma.expertisesWhereInput = {
            technician_expertise: { some: { user_id: q.userId }},
        };

        const [total, expertises] = await this.prisma.$transaction([
            this.prisma.expertises.count({ where }),
            this.prisma.expertises.findMany({ 
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { code: 'asc' }, 
            }),
        ]);

        return {
            items: expertises.map(toExpertiseView),
            total, page, limit
        };
    }

    async findAll(q: FindExpertiseQueryDto): Promise<Paginated<ExpertiseView>> {
        const { page = 1, limit = 20 } = q;
        const where: Prisma.expertisesWhereInput = {
            ...(q.search && {
                OR: [
                    { code: { startsWith: q.search, mode: 'insensitive'}},
                    { name: { contains: q.search, mode: 'insensitive'}},
                ],
            }),
        };

        const [total, expertises] = await this.prisma.$transaction([
            this.prisma.expertises.count({ where }),
            this.prisma.expertises.findMany({ 
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { code: 'asc' }, 
            }),
        ]);

        return {
            items: expertises.map(toExpertiseView),
            total, page, limit
        };
    }

    async create({ dto, actor }: CreateExpertiseMsg): Promise<ExpertiseView> {
        const expertise = await this.createExpertise(dto);
        this.events.created(expertise, actor);
        return expertise;
    }

    async assign({ data, actor }: AssignExpertiseMsg): Promise<{
        user: UserView,
        expertise: ExpertiseView,
        assignedAt: string | undefined,
    }> {
        const user = await this.usersService.findById(data.userId);
        if (actor.sub !== user.id )
            throw new ForbiddenException('Cannot assign expertise to other user');
        if (user.role.code !== Role.TECHNICIAN)
            // chỉ kiểm tra role hiện tại
            throw new BadRequestException('Only assign expertise to TECNICIAN');
        const expertise = await this.findById(data.expertiseId);

        const assigned = await this.prisma.technician_expertise.create({
            data: {
                user_id: user.id,
                expertise_id: expertise.id,
            },
        });

        const view = toAssignExpertiseView(assigned);
        this.events.assigned(view, actor);

        return {
            user,
            expertise,
            assignedAt: view.assignedAt,
        };
    }

    async revoke({ data, actor }: AssignExpertiseMsg): Promise<{
        user: UserView,
        expertise: ExpertiseView,
        revokedAt: string | undefined,
    }> {
        const user = await this.usersService.findById(data.userId);
        if (actor.sub !== user.id )
            throw new ForbiddenException('Cannot revoke other user expertise');
        const expertise = await this.findById(data.expertiseId);
        
        const revoked = await this.prisma.technician_expertise.delete({
            where: {
                user_id_expertise_id: {
                    user_id: user.id,
                    expertise_id: expertise.id,
                },
            },
        });

        const view = toAssignExpertiseView(revoked, new Date());
        this.events.revoked(view, actor);

        return {
            user,
            expertise,
            revokedAt: view.revokedAt,
        };
    }
}
