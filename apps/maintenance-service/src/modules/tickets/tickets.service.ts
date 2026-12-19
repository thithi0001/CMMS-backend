import {
    BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException
} from '@nestjs/common';
import { 
    Role, Paginated, myParseDate,
    TicketView,
    FindTicketMsg,
    CreateTicketMsg,
    UpdateTicketMsg,
    TicketActionMsg, ConfirmTicketMsg,
    TaskStage,
    FindDeviceHistoryMsg,
    ChangeDeviceStateMsg,
    DeviceState,
    TicketStatsMsg,
    TicketStatsSource
} from '@app/shared';
import { TicketEventsPublisher } from '../../messaging/publishers/tickets-events.publisher';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { toTicketView } from '../views.mapper';
import { DevicesClient } from '../../messaging/clients/devices.client';

@Injectable()
export class TicketsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly events: TicketEventsPublisher,
        private readonly devices: DevicesClient,
    ) {}

    async findById(id: number): Promise<TicketView> {
        // const a = await this.prisma.tickets.findUnique({ 
        //     where: { id },
        //     include: {
        //         _count: { select: { task_ticket: true }},
        //         task_ticket: { where: { tasks: { stage: TaskStage.PASS }}},
        //     },
        // });
        const ticket = await this.prisma.tickets.findUnique({ where: { id }});
        if (!ticket) throw new NotFoundException('Ticket not found');
        return toTicketView(ticket);
    }

    async findHistoryByDevice({ deviceId, limit = 5 }: FindDeviceHistoryMsg): Promise<TicketView[]> {
        const take = Math.min(Math.max(limit, 5), 10);
        const tickets = await this.prisma.tickets.findMany({
            where: { device_id: deviceId, is_confirmed: true },
            take,
            orderBy: { created_at: 'desc' },
        });
        return tickets.map(toTicketView);
    }

    async findAll({ q, actor }: FindTicketMsg): Promise<Paginated<TicketView>> {
        const { page = 1, limit = 20, isConfirmed = false, isResolved = false, me = true } = q;
        const dateFilter = {
            ...(q.from !== undefined ? { gte: new Date(q.from) } : {}),
            ...(q.to !== undefined ? { lte: new Date(q.to) } : {}),
        };
        const canViewAll = (actor.roleCode === Role.ADMIN || actor.roleCode === Role.MANAGER);
        const userId = me || !canViewAll ? actor.employeeId : q.userId;
        const where: Prisma.ticketsWhereInput = {
            is_confirmed: isConfirmed,
            is_resolved: isResolved,
            ...(userId && {
                OR: [
                    { creator_id: userId },
                    { confirmer_id: userId },
                ],
            }),
            ...(q.deviceId && { device_id: q.deviceId }),
            ...(q.priority && { priority: q.priority }),
            ...(Object.keys(dateFilter).length > 0 ? { created_at: dateFilter } : {}),
        };

        const [total, items] = await this.prisma.$transaction([
            this.prisma.tickets.count({ where }),
            this.prisma.tickets.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: [
                    { is_confirmed: 'asc' }, // false < true
                    { is_resolved: 'asc' }, // false < true
                    { priority: 'desc' }, // theo thứ tự khai báo enum: high > medium > low
                    { created_at: 'desc' },
                ],
            })
        ]);

        return {
            items: items.map(toTicketView),
            total, page, limit
        }
    }

    async create({ dto, actor }: CreateTicketMsg): Promise<TicketView> {
        const device = await this.devices.findDeviceById(dto.deviceId);
        if (device.currentUsage && device.currentUsage.employeeId !== actor.employeeId)
            throw new ForbiddenException('You do not have permission to create ticket on this device');
        
        const existed = await this.prisma.tickets.findFirst({
            where: {
                device_id: dto.deviceId,
                is_resolved: false,
            },
            select: { id: true },
        });
        if (existed) throw new ConflictException('Device is currently in another ticket that has not been resolved yet');

        const ticket = await this.prisma.$transaction(async tx => {
            const msg: ChangeDeviceStateMsg = {
                id: dto.deviceId,
                data: { newState: DeviceState.BROKEN },
                actor,
            }
            await this.devices.changeDeviceState(msg);
            
            return tx.tickets.create({
                data: {
                    creator_id: actor.employeeId,
                    device_id: dto.deviceId,
                    priority: dto.priority,
                    description: dto.description,
                    img_url: dto.imgUrl,
                },
            });
        });
        const view = toTicketView(ticket);
        this.events.created(view, actor);
        return view;
    }

    async update({ id, data, actor }: UpdateTicketMsg): Promise<TicketView> {
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM tickets
                WHERE id = ${id}
                FOR UPDATE
            `;
            const ticket = await tx.tickets.findUnique({ where: { id }});
            if (!ticket) throw new NotFoundException('Ticket not found');
            if (actor.employeeId !== ticket.creator_id)
                throw new UnauthorizedException('Unauthorized to perform this action');
            if (ticket.is_confirmed)
                throw new ForbiddenException('Forbid to update this ticket');

            const patch: Prisma.ticketsUpdateInput = {
                ...(data.priority && {
                    priority: data.priority,
                    re_priority_at: new Date(),
                }),
                description: data.description,
                img_url: data.imgUrl,
            };
            const changedFields = Object.entries(patch)
                .filter(([,v]) => v !== undefined)
                .map(([k]) => k);
            if (!changedFields.length) 
                return { ticket, changedFields };
    
            const updated = await tx.tickets.update({
                where: { id }, data: patch,
            });
            return { ticket: updated, changedFields };
        });
        
        const view = toTicketView(result.ticket);
        if (result.changedFields.length)
            this.events.updated(view, result.changedFields, actor);
        return view;
    }

    async confirm({ id, data, actor }: ConfirmTicketMsg): Promise<TicketView> {
        // chỉ cho admin với manager confirm 
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM tickets
                WHERE id = ${id}
                FOR UPDATE
            `;
            const ticket = await tx.tickets.findUnique({ where: { id }});
            if (!ticket) throw new NotFoundException('Ticket not found');
            if (!ticket.updated_at 
                || new Date(data.updatedAt).getTime() !== ticket.updated_at.getTime())
                throw new ConflictException('Data has changed; reload and retry');
            if (ticket.is_confirmed)
                throw new ForbiddenException('Ticket has been confirmed');
    
            return tx.tickets.update({
                where: { id }, 
                data: {
                    confirmer_id: actor.employeeId,
                    is_confirmed: true,
                },
            });
        });
        
        const view = toTicketView(result);
        this.events.confirmed(view, actor);
        return view;
    }

    async resolve({ id, actor }: TicketActionMsg): Promise<TicketView> {
        // không cần lock vì chỉ gọi đúng 1 lần và không thể thay đổi
        // chỉ có ticket đã được gắn vào task và task đó đã pass thì mới được resolve 
        const ticket = await this.findById(id);
        if (!ticket.isConfirmed) throw new ConflictException('Ticket must be confirmed');
        if (ticket.isResolved) throw new ConflictException('Ticket is already resolved');
        const existed = await this.prisma.task_ticket.findFirst({
            where: {
                ticket_id: id,
                tasks: { OR: [
                    { stage: TaskStage.PASS },
                    { stage: TaskStage.FAIL },
                ]},
            },
        });
        if (!existed)
            throw new ConflictException('At least one task associated with this ticket must be evaluated');

        const updated = await this.prisma.tickets.update({
            where: { id }, data: { is_resolved: true },
        });
        const view = toTicketView(updated);
        this.events.resolved(view, actor);
        return view;
    }

    async delete({ id, actor }): Promise<TicketView> {
        const result = await this.prisma.$transaction(async tx => {
            await tx.$queryRaw`
                SELECT id FROM tickets 
                WHERE id = ${id}
                FOR UPDATE
            `;
            const ticket = await tx.tickets.findUnique({ where: { id }});
            if (!ticket) throw new NotFoundException('Ticket not found');
            if (actor.employeeId !== ticket.creator_id)
                throw new UnauthorizedException('Unauthorized to perform this action');
            if (ticket.is_confirmed)
                throw new ForbiddenException('Ticket is already confirmed');
            
            await tx.tickets.delete({ where: { id }});
            return { ticket };
        });
        
        const view = toTicketView(result.ticket);
        this.events.deleted(view, actor);
        return view;
    }

    async stats({ q }: TicketStatsMsg): Promise<TicketStatsSource> {
        const { from, to } = q;
        const where: Prisma.ticketsWhereInput = {};
        if (from || to) {
            const createdAt: { gte?: Date; lt?: Date } = {};
            if (from) createdAt.gte = new Date(`${from}T00:00:00.000Z`);
            if (to) {
                const toExclusive = new Date(`${to}T00:00:00.000Z`);
                toExclusive.setUTCDate(toExclusive.getUTCDate() + 1);
                createdAt.lt = toExclusive;
            }
            where.created_at = createdAt;
        }

        const tickets = await this.prisma.tickets.findMany({
            where, 
            select: { 
                id: true, 
                priority: true, 
                is_confirmed: true, 
                is_resolved: true, 
            },
        });

        return { tickets };
    }

}
