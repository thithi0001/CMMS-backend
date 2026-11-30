import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  AiSource,
  ConversationDetail,
  ConversationView,
  GetConversationMsg,
  ListConversationsMsg,
  MessageView,
  Paginated,
} from '@app/shared';
import { PrismaService } from '../../prisma/prisma.service';
import type { ChatHistoryItem } from './prompts';

@Injectable()
export class ConversationsService {
  private readonly historyMessages: number;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.historyMessages = Number(config.get('CHAT_HISTORY_MESSAGES', 6));
  }

  async loadHistory(conversationId: number | undefined, userId: number) {
    if (!conversationId) return { conversation: null, history: [] as ChatHistoryItem[] };
    const conversation = await this.prisma.conversations.findFirst({
      where: { id: conversationId, user_id: userId },
    });
    if (!conversation) throw new NotFoundException('Không tìm thấy cuộc hội thoại');

    const lastMessages = await this.prisma.messages.findMany({
      where: { conversation_id: conversationId },
      orderBy: { created_at: 'desc' },
      take: this.historyMessages,
    });
    const history = lastMessages
      .reverse()
      .map<ChatHistoryItem>((message) => ({ role: message.role, content: message.content }));
    return { conversation, history };
  }

  async saveTurn(params: {
    conversationId?: number;
    userId: number;
    deviceId?: number;
    ticketId?: number;
    question: string;
    answer: string;
    sources: AiSource[];
  }): Promise<number> {
    return this.prisma.$transaction(async (transaction) => {
      const id =
        params.conversationId ??
        (
          await transaction.conversations.create({
            data: {
              user_id: params.userId,
              title: params.question.slice(0, 80),
              device_id: params.deviceId,
              ticket_id: params.ticketId,
            },
          })
        ).id;
      const now = Date.now();
      await transaction.messages.createMany({
        data: [
          {
            conversation_id: id,
            role: 'USER',
            content: params.question,
            created_at: new Date(now),
          },
          {
            conversation_id: id,
            role: 'ASSISTANT',
            content: params.answer,
            sources: params.sources.map((source) => ({
              index: source.index,
              documentId: source.documentId,
              title: source.title,
              fileName: source.fileName,
              page: source.page,
              snippet: source.snippet,
              score: source.score,
            })),
            created_at: new Date(now + 1),
          },
        ],
      });
      await transaction.conversations.update({
        where: { id },
        data: { updated_at: new Date() },
      });
      return id;
    });
  }

  async list({ query, actor }: ListConversationsMsg): Promise<Paginated<ConversationView>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where = { user_id: actor.sub };
    const [conversations, total] = await this.prisma.$transaction([
      this.prisma.conversations.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { updated_at: 'desc' },
      }),
      this.prisma.conversations.count({ where }),
    ]);
    return {
      items: conversations.map((conversation) => ({
        id: conversation.id,
        title: conversation.title,
        deviceId: conversation.device_id,
        ticketId: conversation.ticket_id,
        createdAt: conversation.created_at.toISOString(),
        updatedAt: conversation.updated_at.toISOString(),
      })),
      total,
      page,
      limit,
    };
  }

  async get({ id, actor }: GetConversationMsg): Promise<ConversationDetail> {
    const conversation = await this.prisma.conversations.findFirst({
      where: { id, user_id: actor.sub },
      include: { messages: { orderBy: { created_at: 'asc' } } },
    });
    if (!conversation) throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    return {
      id: conversation.id,
      title: conversation.title,
      deviceId: conversation.device_id,
      ticketId: conversation.ticket_id,
      createdAt: conversation.created_at.toISOString(),
      updatedAt: conversation.updated_at.toISOString(),
      messages: conversation.messages.map<MessageView>((message) => ({
        id: message.id,
        role: message.role,
        content: message.content,
        sources: (message.sources as AiSource[] | null) ?? null,
        createdAt: message.created_at.toISOString(),
      })),
    };
  }
}
