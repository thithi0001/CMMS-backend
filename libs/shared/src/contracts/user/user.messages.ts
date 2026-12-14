import { JwtPayload } from "@app/shared/types/jwt-payload";
import { Role } from "@app/shared/types/role";
import { 
    CreateUserDto, UpdateUserDto, ChangePasswordDto,
    CreateDepartmentDto,
    CreateEmployeeDto, EndEmployeeDto, FindEmployeeQueryDto,
    CreateExpertiseDto, AssignExpertiseDto
} from './user.dto';

// === USERS ===
export interface CreateUserMsg { dto: CreateUserDto; actor: JwtPayload }
export interface FindUserByIdMsg { id: number }
export interface UpdateUserMsg { id: number, data: UpdateUserDto, actor: JwtPayload }
export interface UpdateRoleMsg { id: number, roleCode: Role, actor: JwtPayload }
export interface ChangePasswordMsg { actor: JwtPayload, dto: ChangePasswordDto }
export interface DeactivateUserMsg { id: number; actor: JwtPayload }

// === DEPARTMENTS ===
export interface CreateDepartmentMsg { dto: CreateDepartmentDto, actor: JwtPayload }

// === EMPLOYEES ===
export interface CreateEmployeeMsg { dto: CreateEmployeeDto, actor: JwtPayload }
export interface EndEmployeeMsg { id: number, data: EndEmployeeDto, actor: JwtPayload }
export interface FindEmployeeMsg { q: FindEmployeeQueryDto, actor: JwtPayload }

// === EXPERTISES ===
export interface CreateExpertiseMsg { dto: CreateExpertiseDto, actor: JwtPayload }
export interface AssignExpertiseMsg { data: AssignExpertiseDto, actor: JwtPayload }

