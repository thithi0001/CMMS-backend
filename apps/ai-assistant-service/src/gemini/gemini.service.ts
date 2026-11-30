import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI, type EmbedContentConfig, type Schema } from '@google/genai';
import { formatDocumentV2, formatQueryV2 } from './embedding-format';

export interface GeminiTurn {
  role: 'user' | 'model';
  parts: { text: string }[];
}

export interface GenerateParams {
  tier: 'chat' | 'fast';
  system: string;
  contents: string | GeminiTurn[];
  temperature?: number;
  maxOutputTokens?: number;
  responseSchema?: Schema;
}

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly ai: GoogleGenAI;
  private readonly chatModel: string;
  private readonly fastModel: string;
  private readonly embeddingModel: string;
  readonly dimensions: number;

  constructor(config: ConfigService) {
    this.ai = new GoogleGenAI({ apiKey: config.getOrThrow<string>('GEMINI_API_KEY') });
    this.chatModel = config.getOrThrow<string>('GEMINI_CHAT_MODEL');
    this.fastModel = config.getOrThrow<string>('GEMINI_FAST_MODEL');
    this.embeddingModel = config.getOrThrow<string>('GEMINI_EMBEDDING_MODEL');
    this.dimensions = Number(config.getOrThrow<string>('EMBEDDING_DIMENSIONS'));
  }

  async embedOne(
    text: string,
    kind: 'document' | 'query',
    title?: string,
  ): Promise<number[]> {
    const isV2 = this.embeddingModel.includes('embedding-2');
    const contents = isV2
      ? kind === 'query'
        ? formatQueryV2(text)
        : formatDocumentV2(text, title)
      : text;
    const config: EmbedContentConfig = { outputDimensionality: this.dimensions };
    if (!isV2) {
      config.taskType = kind === 'document' ? 'RETRIEVAL_DOCUMENT' : 'RETRIEVAL_QUERY';
    }

    const response = await this.withRetry(
      () => this.ai.models.embedContent({ model: this.embeddingModel, contents, config }),
      'embed',
    );
    const values = response.embeddings?.[0]?.values;
    if (!values?.length) {
      throw new ServiceUnavailableException('Gemini không trả về embedding');
    }
    if (values.length !== this.dimensions) {
      throw new Error(
        `Embedding có ${values.length} chiều nhưng EMBEDDING_DIMENSIONS=${this.dimensions}`,
      );
    }
    return values;
  }

  async embedMany(
    texts: string[],
    kind: 'document' | 'query',
    title?: string,
  ): Promise<number[][]> {
    const output: number[][] = new Array(texts.length);
    const concurrency = 4;
    for (let i = 0; i < texts.length; i += concurrency) {
      const batch = texts.slice(i, i + concurrency);
      const vectors = await Promise.all(batch.map((text) => this.embedOne(text, kind, title)));
      vectors.forEach((vector, j) => {
        output[i + j] = vector;
      });
    }
    return output;
  }

  async generate(params: GenerateParams): Promise<string> {
    const model = params.tier === 'chat' ? this.chatModel : this.fastModel;
    const response = await this.withRetry(
      () =>
        this.ai.models.generateContent({
          model,
          contents: params.contents,
          config: {
            systemInstruction: params.system,
            temperature: params.temperature ?? 0.2,
            maxOutputTokens: params.maxOutputTokens,
            ...(params.responseSchema
              ? { responseMimeType: 'application/json', responseSchema: params.responseSchema }
              : {}),
          },
        }),
      `generate(${params.tier})`,
    );

    const usage = response.usageMetadata;
    if (usage) {
      this.logger.log(
        `tokens[${params.tier}] prompt=${usage.promptTokenCount} output=${usage.candidatesTokenCount} total=${usage.totalTokenCount}`,
      );
    }
    const text = response.text?.trim();
    if (!text) {
      throw new ServiceUnavailableException('Mô hình không trả về nội dung');
    }
    return text;
  }

  private async withRetry<T>(operation: () => Promise<T>, label: string): Promise<T> {
    const maxAttempts = 4;
    for (let attempt = 1; ; attempt++) {
      try {
        return await operation();
      } catch (error: unknown) {
        const status = this.getStatus(error);
        const retryable = [429, 500, 503, 504].includes(status);
        if (!retryable || attempt >= maxAttempts) {
          const message = error instanceof Error ? error.message : String(error);
          this.logger.error(`${label} thất bại (status=${status}): ${message}`);
          throw new ServiceUnavailableException(
            status === 429
              ? 'Gemini đang quá tải hoặc hết quota, vui lòng thử lại sau'
              : 'Không gọi được dịch vụ AI',
          );
        }
        await new Promise((resolve) =>
          setTimeout(resolve, 500 * 2 ** (attempt - 1) + Math.random() * 250),
        );
      }
    }
  }

  private getStatus(error: unknown): number {
    if (typeof error !== 'object' || error === null) return 0;
    if ('status' in error) return Number(error.status);
    if ('code' in error) return Number(error.code);
    return 0;
  }
}
