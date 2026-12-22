import { Injectable } from '@nestjs/common';
import { DocumentStatus } from '@app/shared';
import { Prisma } from '../../prisma/generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { Chunk } from './text-chunker';

export interface ChunkHit {
	chunkId: number;
	documentId: number;
	title: string;
	fileName: string;
	pageNumber: number | null;
	content: string;
	score: number;
}

export interface SearchFilter {
	deviceType?: string;
	manufacturer?: string;
}

const toVector = (values: number[]) => `[${values.join(',')}]`;

@Injectable()
export class VectorStoreService {
	constructor(private readonly prisma: PrismaService) { }

	async prepareChunkCheckpoint(documentId: number, fingerprint: string, force: boolean) {
		await this.prisma.$transaction(async (transaction) => {
			const rows = await transaction.$queryRaw<{ processing_fingerprint: string | null }[]>`
				SELECT processing_fingerprint
				FROM documents
				WHERE id = ${documentId}
				FOR UPDATE
			`;
			if (!rows.length) throw new Error(`Không tìm thấy tài liệu ${documentId}`);

			if (force || rows[0].processing_fingerprint !== fingerprint) {
				await transaction.$executeRaw`
					DELETE FROM document_chunks WHERE document_id = ${documentId}
				`;
				await transaction.$executeRaw`
					UPDATE documents
					SET processing_fingerprint = ${fingerprint}, chunk_count = 0
					WHERE id = ${documentId}
				`;
			}
		});
	}

	async getCompletedChunkIndexes(documentId: number): Promise<Set<number>> {
		const rows = await this.prisma.$queryRaw<{ chunk_index: number }[]>`
			SELECT chunk_index
			FROM document_chunks
			WHERE document_id = ${documentId} AND embedding IS NOT NULL
		`;
		return new Set(rows.map((row) => row.chunk_index));
	}

	async saveChunkBatch(documentId: number, chunks: Chunk[], vectors: number[][]) {
		if (chunks.length !== vectors.length) {
			throw new Error('Số chunk và embedding không khớp');
		}

		await this.prisma.$transaction(
			async (transaction) => {
				for (let index = 0; index < chunks.length; index++) {
					const chunk = chunks[index];
					await transaction.$executeRaw`
						INSERT INTO document_chunks
							(document_id, chunk_index, page_number, content, embedding)
						VALUES
							(${documentId}, ${chunk.index}, ${chunk.pageNumber ?? null},
							${chunk.content}, ${toVector(vectors[index])}::vector)
						ON CONFLICT (document_id, chunk_index) DO UPDATE SET
							page_number = EXCLUDED.page_number,
							content = EXCLUDED.content,
							embedding = EXCLUDED.embedding
					`;
				}
			},
			{ timeout: 60_000, maxWait: 10_000 },
		);
	}

	async search(vector: number[], topK: number, filter: SearchFilter): Promise<ChunkHit[]> {
		const vectorValue = toVector(vector);
		const filters: Prisma.Sql[] = [];
		if (filter.deviceType) {
			filters.push(
				Prisma.sql`
					AND (d.device_type IS NULL OR lower(d.device_type) = lower(${filter.deviceType}))
				`,
			);
		}
		if (filter.manufacturer) {
			filters.push(
				Prisma.sql`
					AND (d.manufacturer IS NULL OR lower(d.manufacturer) = lower(${filter.manufacturer}))
				`,
			);
		}
		const extra = filters.length ? Prisma.join(filters, ' ') : Prisma.empty;

		return this.prisma.$queryRaw<ChunkHit[]>`
      		SELECT c.id AS "chunkId", c.document_id AS "documentId", d.title,
				d.file_name AS "fileName", c.page_number AS "pageNumber", c.content,
				1 - (c.embedding <=> ${vectorValue}::vector) AS score
			FROM document_chunks c
			JOIN documents d ON d.id = c.document_id
			WHERE d.status = ${DocumentStatus.READY}::document_status ${extra}
			ORDER BY c.embedding <=> ${vectorValue}::vector
			LIMIT ${topK}
		`;
	}

	async countChunks(): Promise<number> {
		const rows = await this.prisma.$queryRaw<{ n: bigint }[]>`
      		SELECT count(*)::bigint AS n FROM document_chunks
		`;
		return Number(rows[0]?.n ?? 0);
	}
}
