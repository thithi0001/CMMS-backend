import { JwtPayload } from '../../types/jwt-payload';
import {
  AskDto,
  DiagnoseDto,
  ListConversationsQueryDto,
  RequestDocumentUploadDto,
} from './ai.dto';

export interface RequestDocumentUploadMsg { dto: RequestDocumentUploadDto; actor: JwtPayload }
export interface ConfirmDocumentUploadMsg { id: number; actor: JwtPayload }
export interface DocumentDownloadUrlMsg { id: number; download?: boolean }
export interface DocumentIdMsg { id: number }
export interface AskMsg { dto: AskDto; actor: JwtPayload }
export interface DiagnoseMsg { dto: DiagnoseDto; actor: JwtPayload }
export interface ListConversationsMsg { query: ListConversationsQueryDto; actor: JwtPayload }
export interface GetConversationMsg { id: number; actor: JwtPayload }
