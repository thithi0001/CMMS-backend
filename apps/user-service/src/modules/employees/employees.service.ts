import {
    ConflictException, ForbiddenException, Injectable, NotFoundException
} from "@nestjs/common";
import { 
    CreateEmployeeDto, CreateEmployeeMsg, 
    EndEmployeeMsg, 
    EmployeeView,
    Role,
    FindEmployeeQueryDto,
    FindEmployeeMsg,
    Paginated,
    myParseDate,
} from '@app/shared';
import { EmployeeEventsPublisher } from '../../messaging/publishers/employee-events.publisher';
import { Prisma } from "../../prisma/generated/client";
import { PrismaService } from "../../prisma/prisma.service";
import { toEmployeeView } from "../views.mapper";

@Injectable()
export class EmployeesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly events: EmployeeEventsPublisher,
    ) {}

    private readonly employeeInclude = {
        departments: true,
        users: { select: { username: true, fullname: true, roles: { select: { code: true }}}},
    } satisfies Prisma.employeesInclude;

    // === Nội bộ ===
    findEmployeeById(id: number) {
        return this.prisma.employees.findUnique({
            where: { id },
            include: this.employeeInclude,
        });
    }

    findEmployeeByUserId(userId: number) {
        return this.prisma.employees.findFirst({
            where: { 
                user_id: userId,
                end_date: null, // hiện tại vẫn đang làm việc
            },
            include: this.employeeInclude,
        });
    }

    async createEmployee(dto: CreateEmployeeDto): Promise<EmployeeView> {
        const user = await this.prisma.users.findUnique({
            where: { id: dto.userId },
            select: { id: true },
        });
        if (!user) throw new NotFoundException('User not found');
        const department = await this.prisma.departments.findUnique({ where: { id: dto.departmentId }});
        if (!department) throw new NotFoundException('Department not found');
        
        if (await this.prisma.employees.findFirst({
            where: {
                user_id: user.id,
                end_date: null,
            },
        })) {
            throw new ConflictException('Cannot assign a new position for an employee that is still working');
        }

        const employee = await this.prisma.employees.create({
            data: {
                user_id: user.id,
                department_id: department.id,
                position: dto.position,
                start_date: myParseDate(dto.startDate, 'startDate') || new Date(),
                end_date: myParseDate(dto.endDate, 'endDate'),
            },
            include: this.employeeInclude,
        });

        return toEmployeeView(employee);
    }

    // === RPC ===
    async create({ dto, actor }: CreateEmployeeMsg): Promise<EmployeeView> {
        const employee = await this.createEmployee(dto);
        this.events.created(employee, actor);
        return employee;
    }

    async end({ id, data, actor }: EndEmployeeMsg): Promise<EmployeeView> {
        if (actor.roleCode !== Role.ADMIN) {
            throw new ForbiddenException('ADMIN only');
        }
       
        const employee = await this.prisma.employees.update({
            where: { id },
            data: { end_date: myParseDate(data.endDate, 'endDate') || new Date() },
            include: this.employeeInclude,
        });
        const view = toEmployeeView(employee);
        
        this.events.ended(view, actor);
        return view;
    }

    // muốn update thì phải end trước rồi create

    async findAll(q: FindEmployeeQueryDto): Promise<Paginated<EmployeeView>> {
        const { page = 1, limit = 20, isWorking = true } = q;
        const where: Prisma.employeesWhereInput = {
            ...(isWorking === true && { end_date: null }),
            ...(q.search && { position: { contains: q.search, mode: 'insensitive' }}),
            ...(q.department && { departments: { name: { contains: q.department, mode: 'insensitive' }}}),
        };

        const [total, employees] = await this.prisma.$transaction([
            this.prisma.employees.count({ where }),
            this.prisma.employees.findMany({
                where,
                include: this.employeeInclude,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: [
                    { start_date: 'desc' },
                    { created_at: 'desc' },
                ], 
            }),
        ]);

        return {
            items: employees.map(toEmployeeView),
            total, page, limit 
        };
    }

    async findById(id: number): Promise<EmployeeView> {
        const employee = await this.findEmployeeById(id);
        if (!employee)
            throw new NotFoundException('Employee not found');
        return toEmployeeView(employee);
    }

    async findByUserId(userId: number): Promise<EmployeeView> {
        const employee = await this.findEmployeeByUserId(userId);
        if (!employee) throw new NotFoundException('This user is currently not an employee');
        return toEmployeeView(employee);
    }

    async getHistory({ q, actor }: FindEmployeeMsg): Promise<Paginated<EmployeeView>> {
        const { page = 1, limit = 20, me = true } = q;
        const canViewAll = (actor.roleCode === Role.ADMIN || actor.roleCode === Role.MANAGER);
        const userId = me || !canViewAll ? actor.sub : q.userId;
        const where: Prisma.employeesWhereInput = {
            ...(userId && { user_id: userId }),
        };

        const [total, history] = await this.prisma.$transaction([
            this.prisma.employees.count({ where }),
            this.prisma.employees.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { start_date: 'desc' },
                include: this.employeeInclude,
            }),
        ]);

        return {
            items: history.map(toEmployeeView),
            total, page, limit 
        };
    }
}