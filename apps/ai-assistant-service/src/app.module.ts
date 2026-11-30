import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { StorageModule } from '@app/storage';
import { BusModule } from './bus/bus.module';
import { GeminiModule } from './gemini/gemini.module';
import { MessagingModule } from './messaging/messaging.module';
import { ChatModule } from './modules/chat/chat.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['apps/ai-assistant-service/.env', '.env'],
    }),
    PrismaModule,
    MessagingModule,
    BusModule,
    StorageModule,
    GeminiModule,
    DocumentsModule,
    ChatModule,
  ],
})
export class AppModule {}
