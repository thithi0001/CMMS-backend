import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AI_CMD,
  AskDto,
  AskMsg,
  AskResult,
  ConfirmDocumentUploadMsg,
  ConversationDetail,
  ConversationView,
  DiagnoseDto,
  DiagnoseMsg,
  DocumentDownloadUrlMsg,
  DocumentIdMsg,
  DocumentUploadTicket,
  DocumentView,
  DownloadUrl,
  DownloadUrlQueryDto,
  GetConversationMsg,
  JwtPayload,
  ListConversationsMsg,
  ListConversationsQueryDto,
  ListDocumentsQueryDto,
  Paginated,
  RequestDocumentUploadDto,
  RequestDocumentUploadMsg,
  Role,
} from '@app/shared';
import { BusService } from '../../bus/bus.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('ai')
export class AiAssistantController {
  private readonly aiTimeoutMs: number;

  constructor(
    private readonly bus: BusService,
    config: ConfigService,
  ) {
    this.aiTimeoutMs = Number(config.get('AI_RPC_TIMEOUT_MS', 60_000));
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Post('documents/upload-url')
  requestDocumentUpload(
    @Body() dto: RequestDocumentUploadDto,
    @CurrentUser() actor: JwtPayload,
  ) {
    return this.bus.send<DocumentUploadTicket, RequestDocumentUploadMsg>(
      AI_CMD.REQUEST_DOCUMENT_UPLOAD,
      { dto, actor },
    );
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @HttpCode(202)
  @Post('documents/:id/confirm')
  confirmDocumentUpload(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: JwtPayload,
  ) {
    return this.bus.send<DocumentView, ConfirmDocumentUploadMsg>(
      AI_CMD.CONFIRM_DOCUMENT_UPLOAD,
      { id, actor },
    );
  }

  @Roles(Role.ADMIN)
  @HttpCode(202)
  @Post('documents/reindex')
  reindexAll() {
    return this.bus.send<{ message: string; count: number }>(AI_CMD.REINDEX_ALL, {});
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @HttpCode(202)
  @Post('documents/:id/reindex')
  reindex(@Param('id', ParseIntPipe) id: number) {
    return this.bus.send<DocumentView, DocumentIdMsg>(AI_CMD.REINDEX_DOCUMENT, { id });
  }

  @Roles(Role.ADMIN, Role.MANAGER, Role.TECHNICIAN)
  @Get('documents')
  listDocuments(@Query() query: ListDocumentsQueryDto) {
    return this.bus.send<Paginated<DocumentView>, ListDocumentsQueryDto>(
      AI_CMD.LIST_DOCUMENTS,
      query,
    );
  }

  @Roles(Role.ADMIN, Role.MANAGER, Role.TECHNICIAN)
  @Get('documents/:id')
  getDocument(@Param('id', ParseIntPipe) id: number) {
    return this.bus.send<DocumentView, DocumentIdMsg>(AI_CMD.GET_DOCUMENT, { id });
  }

  @Roles(Role.ADMIN, Role.MANAGER, Role.TECHNICIAN)
  @Get('documents/:id/download-url')
  getDocumentDownloadUrl(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: DownloadUrlQueryDto,
  ) {
    return this.bus.send<DownloadUrl, DocumentDownloadUrlMsg>(
      AI_CMD.GET_DOCUMENT_DOWNLOAD_URL,
      { id, download: query.download },
    );
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Delete('documents/:id')
  deleteDocument(@Param('id', ParseIntPipe) id: number) {
    return this.bus.send<{ message: string }, DocumentIdMsg>(AI_CMD.DELETE_DOCUMENT, { id });
  }

  @Roles(Role.ADMIN, Role.MANAGER, Role.TECHNICIAN)
  @HttpCode(200)
  @Post('ask')
  ask(@Body() dto: AskDto, @CurrentUser() actor: JwtPayload) {
    return this.bus.send<AskResult, AskMsg>(AI_CMD.ASK, { dto, actor }, this.aiTimeoutMs);
  }

  @Roles(Role.ADMIN, Role.MANAGER, Role.TECHNICIAN)
  @HttpCode(200)
  @Post('diagnose')
  diagnose(@Body() dto: DiagnoseDto, @CurrentUser() actor: JwtPayload) {
    return this.bus.send<AskResult, DiagnoseMsg>(
      AI_CMD.DIAGNOSE,
      { dto, actor },
      this.aiTimeoutMs,
    );
  }

  @Roles(Role.ADMIN, Role.MANAGER, Role.TECHNICIAN)
  @Get('conversations')
  listConversations(
    @Query() query: ListConversationsQueryDto,
    @CurrentUser() actor: JwtPayload,
  ) {
    return this.bus.send<Paginated<ConversationView>, ListConversationsMsg>(
      AI_CMD.LIST_CONVERSATIONS,
      { query, actor },
    );
  }

  @Roles(Role.ADMIN, Role.MANAGER, Role.TECHNICIAN)
  @Get('conversations/:id')
  getConversation(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: JwtPayload,
  ) {
    return this.bus.send<ConversationDetail, GetConversationMsg>(
      AI_CMD.GET_CONVERSATION,
      { id, actor },
    );
  }
}
