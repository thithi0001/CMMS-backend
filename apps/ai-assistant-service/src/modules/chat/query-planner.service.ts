import { Injectable, Logger } from '@nestjs/common';
import { Type } from '@google/genai';
import { GeminiService } from '../../gemini/gemini.service';
import type { GatheredContext } from './context.service';
import {
    ChatHistoryItem,
    clip,
    describeDevice,
    describeHistory,
    describeTicket,
    esc,
    PLANNER_SYSTEM_PROMPT,
} from './prompts';

@Injectable()
export class QueryPlannerService {
    private readonly logger = new Logger(QueryPlannerService.name);

    constructor(private readonly gemini: GeminiService) { }

    async plan(params: {
        question: string;
        ctx: GatheredContext;
        chat: ChatHistoryItem[];
    }): Promise<string[]> {
        const { question, ctx, chat } = params;
        const input = [
            ctx.ticket && `<mo_ta_su_co>\n${describeTicket(ctx.ticket)}\n</mo_ta_su_co>`,
            ctx.device && `<thiet_bi>\n${describeDevice(ctx.device)}\n</thiet_bi>`,
            ctx.history.length &&
            `<lich_su_sua_chua>\n${describeHistory(ctx.history)}\n</lich_su_sua_chua>`,
            chat.length &&
            `<hoi_thoai_truoc>\n${chat.map((item) => `${item.role}: ${esc(clip(item.content, 300))}`).join('\n')}\n</hoi_thoai_truoc>`,
            `<cau_hoi>\n${esc(question)}\n</cau_hoi>`,
        ]
            .filter(Boolean)
            .join('\n\n');

        try {
            const text = await this.gemini.generate({
                tier: 'fast',
                system: PLANNER_SYSTEM_PROMPT,
                contents: input,
                temperature: 0,
                maxOutputTokens: 300,
                responseSchema: {
                    type: Type.OBJECT,
                    properties: { queries: { type: Type.ARRAY, items: { type: Type.STRING } } },
                    required: ['queries'],
                },
            });
            const queries = (JSON.parse(text) as { queries?: string[] }).queries
                ?.map((query) => query.trim())
                .filter(Boolean)
                .slice(0, 3);
            if (queries?.length) return queries;
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            this.logger.warn(`Viết lại truy vấn thất bại, dùng truy vấn dự phòng: ${message}`);
        }
        return [
            [ctx.device?.code, ctx.ticket?.description, question].filter(Boolean).join(' ').slice(0, 300),
        ];
    }
}
