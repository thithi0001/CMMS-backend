import { Injectable, Logger } from '@nestjs/common';
import type { AiSource, AskMsg, AskResult, DiagnoseMsg, JwtPayload } from '@app/shared';
import { GeminiService } from '../../gemini/gemini.service';
import { AiEventsPublisher } from '../../messaging/ai-events.publisher';
import { ContextService } from './context.service';
import { ConversationsService } from './conversations.service';
import { QueryPlannerService } from './query-planner.service';
import { RetrievalService } from './retrieval.service';
import {
    ANSWER_SYSTEM_PROMPT,
    buildAnswerContents,
    DEFAULT_DIAGNOSE_QUESTION,
} from './prompts';

interface RunParams {
    operation: 'ask' | 'diagnose';
    question: string;
    conversationId?: number;
    deviceId?: number;
    ticketId?: number;
    taskId?: number;
    userId: number;
    actor: JwtPayload;
}

@Injectable()
export class ChatService {
    private readonly logger = new Logger(ChatService.name);

    constructor(
        private readonly context: ContextService,
        private readonly planner: QueryPlannerService,
        private readonly retrieval: RetrievalService,
        private readonly conversations: ConversationsService,
        private readonly gemini: GeminiService,
        private readonly events: AiEventsPublisher,
    ) { }

    ask({ dto, actor }: AskMsg): Promise<AskResult> {
        return this.run({ ...dto, operation: 'ask', userId: actor.sub, actor });
    }

    diagnose({ dto, actor }: DiagnoseMsg): Promise<AskResult> {
        const note = dto.note?.trim();
        const question = note
            ? `${DEFAULT_DIAGNOSE_QUESTION}\nGhi chú thêm của kỹ thuật viên: ${note}`
            : DEFAULT_DIAGNOSE_QUESTION;
        return this.run({
            operation: 'diagnose',
            question,
            ticketId: dto.ticketId,
            conversationId: dto.conversationId,
            userId: actor.sub,
            actor,
        });
    }

    private async run(params: RunParams): Promise<AskResult> {
        const startedAt = Date.now();
        this.logger.log(
            `Bắt đầu ${params.operation} conversationId=${params.conversationId ?? 'new'} ` +
            `deviceId=${params.deviceId ?? 'none'} ticketId=${params.ticketId ?? 'none'}`,
        );
        try {
            const { conversation, history: chat } = await this.conversations.loadHistory(
                params.conversationId,
                params.userId,
            );
            const deviceId = params.deviceId ?? conversation?.device_id ?? undefined;
            const ticketId = params.ticketId ?? conversation?.ticket_id ?? undefined;
            const context = await this.context.gather({ deviceId, ticketId, actor: params.actor });
            const queries = await this.planner.plan({ question: params.question, ctx: context, chat });
            const hits = await this.retrieval.retrieve(queries, {
                deviceType: context.device?.category?.name,
                manufacturer: context.device?.manufacturer?.name,
            });
            const answer = await this.gemini.generate({
                tier: 'chat',
                system: ANSWER_SYSTEM_PROMPT,
                contents: buildAnswerContents({
                    question: params.question,
                    device: context.device,
                    ticket: context.ticket,
                    history: context.history,
                    hits,
                    chat,
                }),
                temperature: 0.2,
                maxOutputTokens: 8192,
            });

            const sources: AiSource[] = hits.map((hit, index) => ({
                index: index + 1,
                documentId: hit.documentId,
                title: hit.title,
                fileName: hit.fileName,
                page: hit.pageNumber,
                snippet: hit.content.slice(0, 300),
                score: Number(hit.score.toFixed(3)),
            }));
            const conversationId = await this.conversations.saveTurn({
                conversationId: params.conversationId,
                userId: params.userId,
                deviceId,
                ticketId,
                taskId: params.taskId,
                question: params.question,
                answer,
                sources,
            });
            this.events.questionAsked({
                conversationId,
                userId: params.userId,
                deviceId,
                ticketId,
                questionLength: params.question.length,
                chunkCount: hits.length,
                hadContext: Boolean(context.device || context.ticket),
            }, params.actor);
            this.logger.log(
                `Hoàn tất ${params.operation} conversationId=${conversationId} ` +
                `queries=${queries.length} sources=${sources.length} durationMs=${Date.now() - startedAt}`,
            );
            return {
                conversationId,
                answer,
                sources,
                queries,
                context: {
                    hasDevice: Boolean(context.device),
                    hasTicket: Boolean(context.ticket),
                    historyCount: context.history.length,
                    warnings: context.warnings,
                },
            };
        } catch (error: unknown) {
            const errorName = error instanceof Error ? error.name : 'UnknownError';
            this.logger.error(
                `${params.operation} thất bại conversationId=${params.conversationId ?? 'new'} ` +
                `error=${errorName} durationMs=${Date.now() - startedAt}`,
            );
            throw error;
        }
    }
}
