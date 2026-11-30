import { Injectable } from '@nestjs/common';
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
  constructor(private readonly prisma: PrismaService) {}

  async replaceChunks(documentId: number, chunks: Chunk[], vectors: number[][]) {
    if (chunks.length !== vectors.length) {
      throw new Error('Số chunk và embedding không khớp');
    }

    await this.prisma.$transaction(
      async (transaction) => {
        await transaction.$executeRaw`
          DELETE FROM document_chunks WHERE document_id = ${documentId}`;
        for (let index = 0; index < chunks.length; index++) {
          const chunk = chunks[index];
          await transaction.$executeRaw`
            INSERT INTO document_chunks
              (document_id, chunk_index, page_number, content, embedding)
            VALUES
              (${documentId}, ${chunk.index}, ${chunk.pageNumber ?? null},
               ${chunk.content}, ${toVector(vectors[index])}::vector)`;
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
        Prisma.sql`AND (d.device_type IS NULL OR lower(d.device_type) = lower(${filter.deviceType}))`,
      );
    }
    if (filter.manufacturer) {
      filters.push(
        Prisma.sql`AND (d.manufacturer IS NULL OR lower(d.manufacturer) = lower(${filter.manufacturer}))`,
      );
    }
    const extra = filters.length ? Prisma.join(filters, ' ') : Prisma.empty;

    return this.prisma.$queryRaw<ChunkHit[]>`
      SELECT c.id AS "chunkId", c.document_id AS "documentId", d.title,
             d.file_name AS "fileName", c.page_number AS "pageNumber", c.content,
             1 - (c.embedding <=> ${vectorValue}::vector) AS score
      FROM document_chunks c
      JOIN documents d ON d.id = c.document_id
      WHERE d.status = 'READY' ${extra}
      ORDER BY c.embedding <=> ${vectorValue}::vector
      LIMIT ${topK}`;
  }

  async countChunks(): Promise<number> {
    const rows = await this.prisma.$queryRaw<{ n: bigint }[]>`
      SELECT count(*)::bigint AS n FROM document_chunks`;
    return Number(rows[0]?.n ?? 0);
  }
}
