import {
	ConflictException,
	ForbiddenException,
	Injectable,
	Logger,
	NotFoundException,
	OnApplicationBootstrap,
	OnModuleDestroy,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import {
	AiStats,
	ConfirmDocumentUploadMsg,
	DocumentDownloadUrlMsg,
	DocumentIdMsg,
	DocumentUploadTicket,
	DocumentView,
	DownloadUrl,
	ListDocumentsQueryDto,
	Paginated,
	RequestDocumentUploadMsg,
	DocumentStatus,
	Role,
} from '@app/shared';
import {
	FILE_PURPOSES,
	STORAGE_POLICIES,
	StorageService,
	UploadRejectedException,
} from '@app/storage';
import { GeminiService } from '../../gemini/gemini.service';
import { AiEventsPublisher } from '../../messaging/ai-events.publisher';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { toDocumentView } from './document.mapper';
import { assertSignature, parseDocument } from './document-parser';
import { chunkPages } from './text-chunker';
import { VectorStoreService } from './vector-store.service';

const CHECKPOINT_BATCH_SIZE = 8;

@Injectable()
export class DocumentsService implements OnApplicationBootstrap, OnModuleDestroy {
	private readonly logger = new Logger(DocumentsService.name);
	private readonly chunkSize: number;
	private readonly chunkOverlap: number;
	private readonly cleanupEveryMs: number;
	private readonly pendingTtlMs: number;
	private timer?: NodeJS.Timeout;

	constructor(
		private readonly prisma: PrismaService,
		private readonly gemini: GeminiService,
		private readonly store: VectorStoreService,
		private readonly storage: StorageService,
		private readonly events: AiEventsPublisher,
		config: ConfigService,
	) {
		this.chunkSize = Number(config.get('CHUNK_SIZE_CHARS', 1200));
		this.chunkOverlap = Number(config.get('CHUNK_OVERLAP_CHARS', 200));
		this.cleanupEveryMs = Number(config.get('CLEANUP_INTERVAL_MINUTES', 30)) * 60_000;
		this.pendingTtlMs = Number(config.get('PENDING_TTL_MINUTES', 60)) * 60_000;
	}

	async onApplicationBootstrap() {
		const { count } = await this.prisma.documents.updateMany({
			where: { status: DocumentStatus.PROCESSING },
			data: {
				status: DocumentStatus.FAILED,
				error_message: 'Bị gián đoạn do service khởi động lại',
			},
		});
		if (count) this.logger.warn(`Đã đánh dấu FAILED ${count} tài liệu bị kẹt`);

		this.logger.log(`Bắt đầu dọn upload dở định kỳ intervalMs=${this.cleanupEveryMs}`);
		this.timer = setInterval(() => {
			void this.cleanupStaleUploads().catch((error: unknown) => {
				this.logger.error(`Dọn tài liệu upload dở thất bại: ${this.errorMessage(error)}`);
			});
		}, this.cleanupEveryMs);
		this.timer.unref();
	}

	onModuleDestroy() {
		if (this.timer) clearInterval(this.timer);
	}

	async requestUpload({ dto, actor }: RequestDocumentUploadMsg): Promise<DocumentUploadTicket> {
		const { objectKey, ticket } = await this.storage.createUpload({
			purpose: FILE_PURPOSES.AI_DOCUMENT,
			fileName: dto.fileName,
			mimeType: dto.mimeType,
			sizeBytes: dto.sizeBytes,
		});
		const document = await this.prisma.documents.create({
			data: {
				object_key: objectKey,
				status: DocumentStatus.UPLOADING,
				title: dto.title?.trim() || dto.fileName.replace(/\.[^.]+$/, ''),
				file_name: dto.fileName,
				mime_type: dto.mimeType,
				size_bytes: dto.sizeBytes,
				device_type: dto.deviceType?.trim() || null,
				manufacturer: dto.manufacturer?.trim() || null,
				device_model: dto.deviceModel?.trim() || null,
				uploaded_by: actor.sub,
			},
		});
		this.logger.log(
			`Tạo upload tài liệu documentId=${document.id} sizeBytes=${dto.sizeBytes}`,
		);
		return { documentId: document.id, ...ticket };
	}

	async confirmUpload({ id, actor }: ConfirmDocumentUploadMsg): Promise<DocumentView> {
		const document = await this.findOrFail(id);
		if (document.uploaded_by !== actor.sub && actor.roleCode !== Role.ADMIN) {
			throw new ForbiddenException('Bạn không có quyền xác nhận tài liệu này');
		}
		if (document.status !== DocumentStatus.UPLOADING) return toDocumentView(document);

		let sizeBytes: number;
		try {
			({ sizeBytes } = await this.storage.verifyUpload({
				objectKey: document.object_key,
				purpose: FILE_PURPOSES.AI_DOCUMENT,
				mimeType: document.mime_type,
			}));
		} catch (error: unknown) {
			if (error instanceof UploadRejectedException) {
				try {
					await this.prisma.documents.delete({ where: { id } });
				} catch (deleteError: unknown) {
					this.logger.error(
						`Không xóa được bản ghi tài liệu ${id} sau khi upload bị từ chối: ${this.errorMessage(deleteError)}`,
					);
				}
			}
			throw error;
		}

		const { count } = await this.prisma.documents.updateMany({
			where: { id, status: DocumentStatus.UPLOADING },
			data: { status: DocumentStatus.PROCESSING, size_bytes: sizeBytes },
		});
		if (!count) return this.get({ id });

		this.logger.log(`Bắt đầu xử lý tài liệu documentId=${id} sizeBytes=${sizeBytes}`);
		this.events.documentUploaded(
			{ documentId: id, fileName: document.file_name, sizeBytes },
			actor,
		);
		setImmediate(() => void this.process(id));
		return this.get({ id });
	}

	private async process(id: number, force = false) {
		const startedAt = Date.now();
		let fileName = String(id);
		try {
			const document = await this.prisma.documents.findUniqueOrThrow({ where: { id } });
			fileName = document.file_name;
			const buffer = await this.storage.readObject(
				document.object_key,
				STORAGE_POLICIES[FILE_PURPOSES.AI_DOCUMENT].maxBytes,
			);
			assertSignature(buffer, document.mime_type);
			const pages = await parseDocument(buffer, document.mime_type);
			const chunks = chunkPages(pages, { size: this.chunkSize, overlap: this.chunkOverlap });
			if (!chunks.length) {
				throw new Error('Không trích xuất được văn bản (có thể là file scan/ảnh, chưa hỗ trợ OCR)');
			}
			this.logger.log(`Đã trích xuất tài liệu documentId=${id} chunks=${chunks.length}`);

			const fingerprint = createHash('sha256')
				.update(
					JSON.stringify({
						version: this.gemini.embeddingVersion,
						title: document.title,
						chunkSize: this.chunkSize,
						chunkOverlap: this.chunkOverlap,
						chunks,
					}),
				)
				.digest('hex');
			await this.store.prepareChunkCheckpoint(id, fingerprint, force);

			const completed = await this.store.getCompletedChunkIndexes(id);
			await this.prisma.documents.update({
				where: { id },
				data: { chunk_count: completed.size },
			});
			for (let offset = 0; offset < chunks.length; offset += CHECKPOINT_BATCH_SIZE) {
				const batch = chunks
					.slice(offset, offset + CHECKPOINT_BATCH_SIZE)
					.filter((chunk) => !completed.has(chunk.index));
				if (!batch.length) continue;

				const vectors = await this.gemini.embedMany(
					batch.map((chunk) => chunk.content),
					'document',
					document.title,
				);
				await this.store.saveChunkBatch(id, batch, vectors);
				batch.forEach((chunk) => completed.add(chunk.index));
				await this.prisma.documents.update({
					where: { id },
					data: { chunk_count: completed.size },
				});
			}
			if (completed.size !== chunks.length) {
				throw new Error(`Checkpoint không đầy đủ: ${completed.size}/${chunks.length} đoạn`);
			}

			await this.prisma.documents.update({
				where: { id },
				data: {
					status: DocumentStatus.READY,
					chunk_count: completed.size,
					error_message: null,
				},
			});
			this.events.documentReady({ documentId: id, fileName, chunkCount: chunks.length });
			this.logger.log(
				`Tài liệu ${id} sẵn sàng (${chunks.length} đoạn) durationMs=${Date.now() - startedAt}`,
			);
		} catch (error: unknown) {
			const reason = this.errorMessage(error);
			this.logger.error(
				`Xử lý tài liệu ${id} thất bại durationMs=${Date.now() - startedAt}: ${reason}`,
			);
			try {
				await this.prisma.documents.update({
					where: { id },
					data: { status: DocumentStatus.FAILED, error_message: reason.slice(0, 500) },
				});
			} catch (updateError: unknown) {
				this.logger.warn(
					`Không cập nhật được trạng thái tài liệu ${id}: ${this.errorMessage(updateError)}`,
				);
			}
			this.events.documentFailed({ documentId: id, fileName, reason: reason.slice(0, 200) });
		}
	}

	async reindex({ id }: DocumentIdMsg): Promise<DocumentView> {
		const document = await this.findOrFail(id);
		if (
			document.status === DocumentStatus.UPLOADING ||
			document.status === DocumentStatus.PROCESSING
		) {
			throw new ConflictException('Tài liệu đang được tải lên hoặc xử lý');
		}
		await this.prisma.documents.update({
			where: { id },
			data: { status: DocumentStatus.PROCESSING, error_message: null },
		});
		this.logger.log(`Yêu cầu reindex tài liệu documentId=${id}`);
		setImmediate(() => void this.process(id, document.status === DocumentStatus.READY));
		return this.get({ id });
	}

	async reindexAll(): Promise<{ message: string; count: number }> {
		const documents = await this.prisma.documents.findMany({
			where: { status: { in: [DocumentStatus.READY, DocumentStatus.FAILED] } },
			select: { id: true, status: true },
		});
		const ids = documents.map((document) => document.id);
		await this.prisma.documents.updateMany({
			where: { id: { in: ids } },
			data: { status: DocumentStatus.PROCESSING, error_message: null },
		});
		this.logger.log(`Yêu cầu reindex tất cả documents=${ids.length}`);
		setImmediate(() =>
			void this.processSequentially(
				documents.map((document) => ({
					id: document.id,
					force: document.status === DocumentStatus.READY,
				})),
			),
		);
		return { message: `Đang embed lại ${ids.length} tài liệu`, count: ids.length };
	}

	private async processSequentially(documents: { id: number; force: boolean }[]) {
		for (const document of documents) await this.process(document.id, document.force);
	}

	async list(query: ListDocumentsQueryDto): Promise<Paginated<DocumentView>> {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const where: Prisma.documentsWhereInput = {
			...(query.status && { status: query.status }),
			...(query.deviceType && { device_type: { equals: query.deviceType, mode: 'insensitive' }}),
		};
		const [documents, total] = await this.prisma.$transaction([
			this.prisma.documents.findMany({
				where,
				skip: (page - 1) * limit,
				take: limit,
				orderBy: { created_at: 'desc' },
			}),
			this.prisma.documents.count({ where }),
		]);
		return { items: documents.map(toDocumentView), total, page, limit };
	}

	async get({ id }: DocumentIdMsg): Promise<DocumentView> {
		return toDocumentView(await this.findOrFail(id));
	}

	async getDownloadUrl({ id, download }: DocumentDownloadUrlMsg): Promise<DownloadUrl> {
		const document = await this.findOrFail(id);
		if (document.status === DocumentStatus.UPLOADING) {
			throw new NotFoundException('File chưa được tải lên');
		}
		return this.storage.createDownloadUrl(document.object_key, {
			fileName: document.file_name,
			mimeType: document.mime_type,
			download,
		});
	}

	async remove({ id }: DocumentIdMsg) {
		const document = await this.findOrFail(id);
		await this.storage.deleteObject(document.object_key);
		await this.prisma.documents.delete({ where: { id } });
		this.logger.log(`Đã xóa tài liệu documentId=${id}`);
		return { message: 'Đã xóa tài liệu' };
	}

	async cleanupStaleUploads() {
		const stale = await this.prisma.documents.findMany({
			where: {
				status: DocumentStatus.UPLOADING,
				created_at: { lt: new Date(Date.now() - this.pendingTtlMs) },
			},
			take: 100,
		});
		for (const document of stale) {
			try {
				await this.storage.deleteObject(document.object_key);
				await this.prisma.documents.delete({ where: { id: document.id } });
			} catch (error: unknown) {
				this.logger.warn(`Dọn tài liệu ${document.id} thất bại: ${this.errorMessage(error)}`);
			}
		}
		if (stale.length) this.logger.log(`Đã dọn ${stale.length} tài liệu upload dở`);
	}

	async stats(): Promise<AiStats> {
		const [documents, readyDocuments, conversations, chunks] = await Promise.all([
			this.prisma.documents.count(),
			this.prisma.documents.count({ where: { status: DocumentStatus.READY } }),
			this.prisma.conversations.count(),
			this.store.countChunks(),
		]);
		return { documents, readyDocuments, chunks, conversations };
	}

	private async findOrFail(id: number) {
		const document = await this.prisma.documents.findUnique({ where: { id } });
		if (!document) throw new NotFoundException('Không tìm thấy tài liệu');
		return document;
	}

	private errorMessage(error: unknown): string {
		return error instanceof Error ? error.message : String(error);
	}
}
