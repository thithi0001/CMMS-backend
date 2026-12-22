import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GeminiService } from '../../gemini/gemini.service';
import {
    ChunkHit,
    SearchFilter,
    VectorStoreService,
} from '../documents/vector-store.service';

@Injectable()
export class RetrievalService {
    private readonly logger = new Logger(RetrievalService.name);
    private readonly topK: number;
    private readonly minScore: number;

    constructor(
        private readonly gemini: GeminiService,
        private readonly store: VectorStoreService,
        config: ConfigService,
    ) {
        this.topK = Number(config.get('RETRIEVAL_TOP_K', 6));
        this.minScore = Number(config.get('MIN_SIMILARITY', 0.5));
    }

    async retrieve(queries: string[], filter: SearchFilter): Promise<ChunkHit[]> {
        const startedAt = Date.now();
        const vectors = await this.gemini.embedMany(queries, 'query');
        const lists = await Promise.all(
            vectors.map((vector) => this.store.search(vector, this.topK, filter)),
        );
        const candidateCount = lists.reduce((count, hits) => count + hits.length, 0);
        const best = new Map<number, ChunkHit>();
        for (const hit of lists.flat()) {
            const current = best.get(hit.chunkId);
            if (!current || hit.score > current.score) best.set(hit.chunkId, hit);
        }
        const hits = [...best.values()]
            .filter((hit) => hit.score >= this.minScore)
            .sort((left, right) => right.score - left.score)
            .slice(0, this.topK);
        this.logger.log(
            `Tra cứu tài liệu queries=${queries.length} candidates=${candidateCount} ` +
            `returned=${hits.length} durationMs=${Date.now() - startedAt}`,
        );
        return hits;
    }
}
