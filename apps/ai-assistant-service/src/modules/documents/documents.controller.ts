import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  AI_CMD,
  ConfirmDocumentUploadMsg,
  DocumentDownloadUrlMsg,
  DocumentIdMsg,
  ListDocumentsQueryDto,
  RequestDocumentUploadMsg,
} from '@app/shared';
import { DocumentsService } from './documents.service';

@Controller()
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @MessagePattern(AI_CMD.REQUEST_DOCUMENT_UPLOAD)
  requestUpload(@Payload() message: RequestDocumentUploadMsg) {
    return this.documents.requestUpload(message);
  }

  @MessagePattern(AI_CMD.CONFIRM_DOCUMENT_UPLOAD)
  confirmUpload(@Payload() message: ConfirmDocumentUploadMsg) {
    return this.documents.confirmUpload(message);
  }

  @MessagePattern(AI_CMD.LIST_DOCUMENTS)
  list(@Payload() query: ListDocumentsQueryDto) {
    return this.documents.list(query);
  }

  @MessagePattern(AI_CMD.GET_DOCUMENT)
  get(@Payload() message: DocumentIdMsg) {
    return this.documents.get(message);
  }

  @MessagePattern(AI_CMD.GET_DOCUMENT_DOWNLOAD_URL)
  downloadUrl(@Payload() message: DocumentDownloadUrlMsg) {
    return this.documents.getDownloadUrl(message);
  }

  @MessagePattern(AI_CMD.DELETE_DOCUMENT)
  remove(@Payload() message: DocumentIdMsg) {
    return this.documents.remove(message);
  }

  @MessagePattern(AI_CMD.REINDEX_DOCUMENT)
  reindex(@Payload() message: DocumentIdMsg) {
    return this.documents.reindex(message);
  }

  @MessagePattern(AI_CMD.REINDEX_ALL)
  reindexAll() {
    return this.documents.reindexAll();
  }

  @MessagePattern(AI_CMD.STATS)
  stats() {
    return this.documents.stats();
  }
}
