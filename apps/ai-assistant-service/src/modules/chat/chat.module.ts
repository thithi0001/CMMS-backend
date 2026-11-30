import { Module } from '@nestjs/common';
import { DocumentsModule } from '../documents/documents.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ContextService } from './context.service';
import { ConversationsService } from './conversations.service';
import { QueryPlannerService } from './query-planner.service';
import { RetrievalService } from './retrieval.service';

@Module({
  imports: [DocumentsModule],
  controllers: [ChatController],
  providers: [
    ChatService,
    ContextService,
    ConversationsService,
    QueryPlannerService,
    RetrievalService,
  ],
})
export class ChatModule {}
