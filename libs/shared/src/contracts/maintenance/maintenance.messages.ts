import { JwtPayload } from "@app/shared/types/jwt-payload";
import { 
    AttachToTaskDto,
    ChangeTaskStageDto,
    CreateAcceptanceDto,
    CreateAssigneeDto,
    CreateDamageReportDto,
    CreateDisposeProposalDto,
    CreateTaskDto, 
    CreateTaskProposalDto, 
    CreateTicketDto, 
    FindAcceptanceQueryDto, 
    FindAssigneeQueryDto, 
    FindDamageReportQueryDto, 
    FindDisposeProposalQueryDto, 
    FindTaskProposalQueryDto, 
    FindTaskQueryDto, 
    FindTicketQueryDto, 
    FindDeviceHistoryQueryDto,
    UpdateAcceptanceDto, 
    UpdateDamageReportDto, 
    UpdateDisposeProposalDto, 
    UpdateTaskDto,
    UpdateTaskProposalDto,
    UpdateTicketDto,
    ConfirmAcceptanceDto,
    ConfirmDamageReportDto,
    ConfirmDisposeProposalDto,
    ConfirmTaskProposalDto,
    ConfirmTicketDto,
} from "./maintenance.dto";

// === TASKS ===
export interface CreateTaskMsg { dto: CreateTaskDto, actor: JwtPayload }
export interface UpdateTaskMsg { id: number, data: UpdateTaskDto, actor: JwtPayload }
export interface TaskActionMsg { id: number, actor: JwtPayload }
export interface DeleteTaskMsg extends TaskActionMsg {}
export interface CancelTaskMsg extends DeleteTaskMsg {}
export interface ChangeTaskStageMsg { id: number, data: ChangeTaskStageDto, actor: JwtPayload }
export interface FindTaskMsg { q: FindTaskQueryDto, actor: JwtPayload }
export interface AttachToTaskMsg { id: number, data: AttachToTaskDto, actor: JwtPayload };
export interface FindDeviceHistoryMsg extends FindDeviceHistoryQueryDto {}

// === TICKETS ===
export interface CreateTicketMsg { dto: CreateTicketDto, actor: JwtPayload }
export interface UpdateTicketMsg { id: number, data: UpdateTicketDto, actor: JwtPayload }
export interface TicketActionMsg { id: number, actor: JwtPayload }
export interface ConfirmTicketMsg { id: number, data: ConfirmTicketDto, actor: JwtPayload }
export interface DeleteTicketMsg extends TicketActionMsg {}
export interface FindTicketMsg { q: FindTicketQueryDto, actor: JwtPayload }

// === TASK PROPOSALS ===
export interface CreateTaskProposalMsg { dto: CreateTaskProposalDto, actor: JwtPayload }
export interface UpdateTaskProposalMsg { id: number, data: UpdateTaskProposalDto, actor: JwtPayload }
export interface ConfirmTaskProposalMsg { id: number, data: ConfirmTaskProposalDto, actor: JwtPayload }
export interface DeleteTaskProposalMsg { id: number, actor: JwtPayload }
export interface FindTaskProposalMsg { q: FindTaskProposalQueryDto, actor: JwtPayload }

// === DAMAGE REPORTS ===
export interface CreateDamageReportMsg { dto: CreateDamageReportDto, actor: JwtPayload }
export interface UpdateDamageReportMsg { id: number, data: UpdateDamageReportDto, actor: JwtPayload }
export interface ConfirmDamageReportMsg { id: number, data: ConfirmDamageReportDto, actor: JwtPayload }
export interface DeleteDamageReportMsg { id: number, actor: JwtPayload }
export interface FindDamageReportMsg { q: FindDamageReportQueryDto, actor: JwtPayload }

// === DISPOSE PROPOSALS ===
export interface CreateDisposeProposalMsg { dto: CreateDisposeProposalDto, actor: JwtPayload }
export interface UpdateDisposeProposalMsg { id: number, data: UpdateDisposeProposalDto, actor: JwtPayload }
export interface ConfirmDisposeProposalMsg { id: number, data: ConfirmDisposeProposalDto, actor: JwtPayload }
export interface DeleteDisposeProposalMsg { id: number, actor: JwtPayload }
export interface FindDisposeProposalMsg { q: FindDisposeProposalQueryDto, actor: JwtPayload }

// === ACCEPTANCES ===
export interface CreateAcceptanceMsg { dto: CreateAcceptanceDto, actor: JwtPayload }
export interface UpdateAcceptanceMsg { id: number, data: UpdateAcceptanceDto, actor: JwtPayload }
export interface ConfirmAcceptanceMsg { id: number, data: ConfirmAcceptanceDto, actor: JwtPayload }
export interface DeleteAcceptanceMsg { id: number, actor: JwtPayload }
export interface FindAcceptanceMsg { q: FindAcceptanceQueryDto, actor: JwtPayload }

// === ASSIGNEES ===
export interface CreateAssigneeMsg { dto: CreateAssigneeDto, actor: JwtPayload }
export interface DeleteAssigneeMsg { id: number, actor: JwtPayload }
export interface FindAssigneeMsg { q: FindAssigneeQueryDto, actor: JwtPayload }

