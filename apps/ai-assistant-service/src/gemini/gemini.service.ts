import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
	GoogleGenAI,
	ThinkingLevel,
	type EmbedContentConfig,
	type Schema,
} from '@google/genai';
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

type GenerateTier = GenerateParams['tier'];

const DEFAULT_CHAT_FALLBACK_MODELS =
	[
		'gemini-3.8-flash',
		'gemini-3.6-flash',
		'gemini-3.5-flash-lite',
		'gemini-3.1-flash-lite',
	].join(',');
const DEFAULT_FAST_FALLBACK_MODELS =
	[
		'gemini-3.1-flash-lite',
		'gemini-3.6-flash',
		'gemini-3.8-flash',
		'gemini-4-hydrogen',
	].join(',');
const TRANSIENT_MODEL_COOLDOWN_MS = 60_000;

@Injectable()
export class GeminiService {
	private readonly logger = new Logger(GeminiService.name);
	private readonly ai: GoogleGenAI;
	private readonly models: Record<GenerateTier, string[]>;
	private readonly modelUnavailableUntil = new Map<string, number>();
	private readonly quotaCooldownMs: number;
	private readonly embeddingRequestIntervalMs: number;
	private embeddingQueue: Promise<void> = Promise.resolve();
	private nextEmbeddingRequestAt = 0;
	private readonly embeddingModel: string;
	readonly dimensions: number;

	constructor(config: ConfigService) {
		this.ai = new GoogleGenAI({ apiKey: config.getOrThrow<string>('GEMINI_API_KEY') });
		this.models = {
			chat: this.createModelChain(
				config.getOrThrow<string>('GEMINI_CHAT_MODEL'),
				config.get<string>('GEMINI_CHAT_FALLBACK_MODELS', DEFAULT_CHAT_FALLBACK_MODELS),
			),
			fast: this.createModelChain(
				config.getOrThrow<string>('GEMINI_FAST_MODEL'),
				config.get<string>('GEMINI_FAST_FALLBACK_MODELS', DEFAULT_FAST_FALLBACK_MODELS),
			),
		};
		const quotaCooldownMs = Number(config.get('GEMINI_QUOTA_COOLDOWN_MS', 86_400_000));
		this.quotaCooldownMs =
			Number.isSafeInteger(quotaCooldownMs) && quotaCooldownMs > 0
				? quotaCooldownMs
				: 86_400_000;
		this.embeddingModel = config.getOrThrow<string>('GEMINI_EMBEDDING_MODEL');
		this.dimensions = Number(config.getOrThrow<string>('EMBEDDING_DIMENSIONS'));
		const embeddingRpm = Number(config.get('GEMINI_EMBEDDING_RPM', 70));
		this.embeddingRequestIntervalMs =
			Number.isSafeInteger(embeddingRpm) && embeddingRpm > 0
				? Math.ceil(60_000 / embeddingRpm)
				: Math.ceil(60_000 / 70);
	}

	get embeddingVersion(): string {
		return `${this.embeddingModel}:${this.dimensions}:document-v1`;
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
			async () => {
				await this.waitForEmbeddingSlot();
				return this.ai.models.embedContent({
					model: this.embeddingModel,
					contents,
					config,
				});
			},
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
		let lastError: unknown;
		let attemptedModel = false;

		for (const model of this.models[params.tier]) {
			const unavailableUntil = this.modelUnavailableUntil.get(model) ?? 0;
			if (unavailableUntil > Date.now()) continue;
			if (unavailableUntil) this.modelUnavailableUntil.delete(model);
			attemptedModel = true;

			try {
				const response = await this.withRetry(
					() =>
						this.ai.models.generateContent({
							model,
							contents: params.contents,
							config: {
								systemInstruction: params.system,
								...(model.includes('flash-lite')
									? {}
									: { temperature: params.temperature ?? 0.2 }),
								maxOutputTokens: params.maxOutputTokens,
								thinkingConfig: {
									thinkingLevel: ThinkingLevel.HIGH,
								},
								...(params.responseSchema
									? {
											responseMimeType: 'application/json',
											responseSchema: params.responseSchema,
										}
									: {}),
							},
						}),
					`generate(${params.tier},${model})`,
					true,
				);

				const usage = response.usageMetadata;
				if (usage) {
					this.logger.log(
						`tokens[${params.tier}] model=${model} prompt=${usage.promptTokenCount} output=${usage.candidatesTokenCount} total=${usage.totalTokenCount}`,
					);
				}
				const text = response.text?.trim();
				if (!text) {
					throw new ServiceUnavailableException('Mô hình không trả về nội dung');
				}
				return text;
			} catch (error: unknown) {
				lastError = error;
				const status = this.getStatus(error);
				if (![429, 500, 503, 504].includes(status)) {
					const message = error instanceof Error ? error.message : String(error);
					this.logger.error(
						`generate(${params.tier},${model}) thất bại (status=${status}): ${message}`,
					);
					throw new ServiceUnavailableException(
						status === 429
							? 'Gemini đang quá tải hoặc hết quota, vui lòng thử lại sau'
							: 'Không gọi được dịch vụ AI',
					);
				}

				const quotaExhausted = status === 429 && this.isDailyQuotaExhausted(error);
				this.modelUnavailableUntil.set(
					model,
					Date.now() +
						(quotaExhausted ? this.quotaCooldownMs : TRANSIENT_MODEL_COOLDOWN_MS),
				);
				this.logger.warn(
					`generate(${params.tier}) chuyển model từ ${model}; ` +
						`${quotaExhausted ? 'quota ngày đã hết' : `lỗi tạm thời status=${status}`}`,
				);
			}
		}

		if (!attemptedModel) {
			throw new ServiceUnavailableException(
				'Tất cả model Gemini dự phòng đang trong thời gian chờ quota hoặc giới hạn tốc độ',
			);
		}

		const status = this.getStatus(lastError);
		const message = lastError instanceof Error ? lastError.message : String(lastError);
		this.logger.error(
			`Tất cả model Gemini cho tier=${params.tier} đều thất bại (status=${status}): ${message}`,
		);
		throw new ServiceUnavailableException(
			status === 429
				? 'Quota hoặc giới hạn tốc độ Gemini đã hết trên các model dự phòng'
				: 'Không gọi được dịch vụ AI bằng các model dự phòng',
		);
	}

	private async withRetry<T>(
		operation: () => Promise<T>,
		label: string,
		preserveError = false,
	): Promise<T> {
		const maxAttempts = 4;
		for (let attempt = 1; ; attempt++) {
			try {
				return await operation();
			} catch (error: unknown) {
				const status = this.getStatus(error);
				const retryable = [429, 500, 503, 504].includes(status);
				const quotaExhausted = status === 429 && this.isDailyQuotaExhausted(error);
				if (!retryable || quotaExhausted || attempt >= maxAttempts) {
					const message = error instanceof Error ? error.message : String(error);
					this.logger.error(`${label} thất bại (status=${status}): ${message}`);
					if (preserveError) throw error;
					throw new ServiceUnavailableException(
						status === 429
							? 'Gemini đang quá tải hoặc hết quota, vui lòng thử lại sau'
							: 'Không gọi được dịch vụ AI',
					);
				}
				await new Promise((resolve) =>
					setTimeout(resolve, this.getRetryDelayMs(error, attempt)),
				);
			}
		}
	}

	private async waitForEmbeddingSlot(): Promise<void> {
		const previous = this.embeddingQueue;
		let release!: () => void;
		this.embeddingQueue = new Promise<void>((resolve) => {
			release = resolve;
		});
		await previous;

		try {
			const waitMs = Math.max(0, this.nextEmbeddingRequestAt - Date.now());
			if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs));
			this.nextEmbeddingRequestAt = Date.now() + this.embeddingRequestIntervalMs;
		} finally {
			release();
		}
	}

	private getRetryDelayMs(error: unknown, attempt: number): number {
		const description = this.getErrorDescription(error);
		const retryAfter = /retry[\s_-]*after["'\s:=]+(\d+(?:\.\d+)?)/i.exec(description);
		if (retryAfter) return Math.ceil(Number(retryAfter[1]) * 1000);

		const retryIn = /retry(?:[\s_-]+in|[\s_-]+delay)?[^\d]{0,16}(\d+(?:\.\d+)?)\s*(ms|milliseconds?|s|seconds?|m|minutes?)/i.exec(
			description,
		);
		if (retryIn) {
			const value = Number(retryIn[1]);
			const unit = retryIn[2].toLowerCase();
			if (unit.startsWith('ms') || unit.startsWith('millisecond')) {
				return Math.ceil(value);
			}
			if (unit.startsWith('s')) return Math.ceil(value * 1000);
			return Math.ceil(value * 60_000);
		}

		return 500 * 2 ** (attempt - 1) + Math.random() * 250;
	}

	private createModelChain(primary: string, fallbacks: string): string[] {
		return [
			...new Set([
				primary.trim(),
				...fallbacks
					.split(',')
					.map((model) => model.trim())
					.filter((model) => Boolean(model)),
			]),
		];
	}

	private isDailyQuotaExhausted(error: unknown): boolean {
		const description = this.getErrorDescription(error).replace(/[\s_-]/g, '');
		if (
			description.includes('perminute') ||
			description.includes('requestsperminute') ||
			description.includes('retryin') ||
			description.includes('retryafter')
		) {
			return false;
		}
		return (
			description.includes('perday') ||
			description.includes('dailyquota') ||
			description.includes('requestsperday') ||
			(description.includes('exceeded') && description.includes('quota'))
		);
	}

	private getErrorDescription(error: unknown): string {
		if (typeof error !== 'object' || error === null) return String(error);
		const parts = error instanceof Error ? [error.message] : [];
		for (const key of [
			'message',
			'details',
			'errorDetails',
			'error',
			'response',
			'body',
			'data',
			'headers',
			'cause',
		]) {
			if (!(key in error)) continue;
			const value = Reflect.get(error, key);
			if (typeof value === 'string') {
				parts.push(value);
			} else {
				try {
					parts.push(JSON.stringify(value) ?? String(value));
				} catch {
					parts.push(String(value));
				}
			}
		}
		return parts.join(' ').toLowerCase();
	}

	private getStatus(error: unknown): number {
		if (typeof error !== 'object' || error === null) return 0;
		if ('status' in error) {
			const status = Number(error.status);
			if (Number.isFinite(status)) return status;
		}
		if ('code' in error) {
			const code = Number(error.code);
			if (Number.isFinite(code)) return code;
		}
		return 0;
	}
}
