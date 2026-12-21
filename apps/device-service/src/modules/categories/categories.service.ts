import {
    BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException
} from '@nestjs/common';
import {
    Paginated,
    CategoryView,
    CreateCategoryMsg,
    FindCategoryQueryDto,
    UpdateCategoryMsg,
    DeleteCategoryMsg,
} from '@app/shared';
import { CategoryEventsPublisher } from '../../messaging/publishers/category-events.publisher';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { toCategoryView } from '../views.mapper';

@Injectable()
export class CategoriesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly events: CategoryEventsPublisher,
    ) {}

    // === RPC ===
    async create({ dto, actor }: CreateCategoryMsg): Promise<CategoryView> {
        const existed = await this.prisma.categories.findUnique({ 
            where: { code: dto.code }, select: { id: true },
        });
        if (existed) throw new ConflictException('Category code already exists');
        
        const max = dto.depreciationPeriodMaxMonths;
        const min = dto.depreciationPeriodMinMonths;
        if (max && min && max < min)
            throw new ConflictException(
                'The maximum depreciation period value must be greater than the minimum depreciation period value');

        if (
            (dto.intervalValue && !dto.intervalUnit)
            || (!dto.intervalValue && dto.intervalUnit)
        ) {
            throw new BadRequestException(
                'Both internal value and internal unit must be defined together');
        }
        
        const category = await this.prisma.categories.create({
            data: {
                name: dto.name,
                code: dto.code,
                description: dto.description,
                interval_value: dto.intervalValue,
                interval_unit: dto.intervalUnit,
                min_allocation_period_months: min,
                max_allocation_period_months: max,
            },
        });
        const view = toCategoryView(category);
        this.events.created(view, actor);
        return view;
    }

    async findAll(q: FindCategoryQueryDto): Promise<Paginated<CategoryView>> {
        const { page = 1, limit = 20, isActive = true } = q;
        const where: Prisma.categoriesWhereInput = {
            is_active: isActive,
            ...(q.search && {
                OR: [
                    { code: { startsWith: q.search, mode: 'insensitive' }},
                    { name: { contains: q.search, mode: 'insensitive' }},
                ],
            }),
        };

        const [total, categories] = await this.prisma.$transaction([
            this.prisma.categories.count({ where }),
            this.prisma.categories.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { code: 'asc' },
            }),
        ]);

        return {
            items: categories.map(toCategoryView),
            total, page, limit
        };
    }

    async findById(id: number): Promise<CategoryView> {
        const category = await this.prisma.categories.findUnique({ where: { id }});
        if (!category) throw new NotFoundException('Category not found');
        return toCategoryView(category);
    }

    async update({ id, data, actor }: UpdateCategoryMsg): Promise<CategoryView> {
        if (
            (data.intervalValue && !data.intervalUnit)
            || (!data.intervalValue && data.intervalUnit)
        ) {
            throw new BadRequestException(
                'Both internal value and internal unit must be defined together');
        }

        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM categories
                WHERE id = ${id}
                FOR UPDATE
            `;
            const category = await tx.categories.findUnique({ where: { id }});
            if (!category) throw new NotFoundException('Category not found');

            const min = data.depreciationPeriodMinMonths? data.depreciationPeriodMinMonths : category.min_allocation_period_months;
            const max = data.depreciationPeriodMaxMonths? data.depreciationPeriodMaxMonths : category.max_allocation_period_months;
            if (max && min && max < min) {
                throw new ConflictException(
                    'The maximum depreciation period value must be greater than the minimum depreciation period value');
            }

            // tạm thời không cho sửa category.code 
            // if (data.code !== undefined && data.code !== category.code) {
            //     const codeOwner = await tx.categories.findUnique({
            //         where: { code: data.code },
            //         select: { id: true },
            //     });
            //     if (codeOwner && codeOwner.id !== id)
            //         throw new ConflictException('Category code already exists');
            // }
            
            const patch: Prisma.categoriesUpdateInput = {
                name: data.name,
                // code: data.code,
                description: data.description,
                interval_value: data.intervalValue,
                interval_unit: data.intervalUnit,
                min_allocation_period_months: min,
                max_allocation_period_months: max,
            };
            const changedFields = Object.entries(patch)
                .filter(([,v]) => v !== undefined)
                .map(([k]) => k);
            if (!changedFields.length) 
                return { category, changedFields };
            
            const updated = await tx.categories.update({
                where: { id }, data: patch,
            });
            return { category: updated, changedFields };
        });
        
        const view = toCategoryView(result.category);
        if (result.changedFields.length)
            this.events.updated(view, result.changedFields, actor);
        return view;
    }
    
    async delete({ id, actor }: DeleteCategoryMsg): Promise<CategoryView> {
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM categories
                WHERE id = ${id}
                FOR UPDATE
            `;
            const category = await tx.categories.findUnique({ where: { id }});
            if (!category) throw new NotFoundException('Category not found');
            if (!category.is_active) return { category, newlyDeleted: false };
            
            const updated = await this.prisma.categories.update({
                where: { id },
                data: { is_active: false },
            });
            return { category: updated, newlyDeleted: true };
        });

        const view = toCategoryView(result.category);
        if (result.newlyDeleted)
            this.events.deleted(view, actor);
        return view;
    }
}
