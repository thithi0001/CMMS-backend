import {
    Injectable,
    Logger,
    OnApplicationBootstrap,
    OnModuleDestroy,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
    getTicketReRankingWhere,
    TICKET_RE_RANKING_RULES,
} from './re-ranking-ticket.policy';

const RE_RANKING_INTERVAL_MS = 6 * 60 * 60 * 1000;

@Injectable()
export class ReRankingTicketJob
    implements OnApplicationBootstrap, OnModuleDestroy {
    private readonly logger = new Logger(ReRankingTicketJob.name);
    private interval?: ReturnType<typeof setInterval>;
    private isRunning = false;

    constructor(private readonly prisma: PrismaService) {}

    async onApplicationBootstrap(): Promise<void> {
        this.interval = setInterval(() => void this.run(), RE_RANKING_INTERVAL_MS);
        await this.run();
    }

    onModuleDestroy(): void {
        if (this.interval) clearInterval(this.interval);
    }

    private async run(): Promise<void> {
        if (this.isRunning) {
            this.logger.warn(
                'Skipping re-ranking-ticket run because a previous run is still in progress',
            );
            return;
        }

        this.isRunning = true;
        const now = new Date();

        try {
            const results = await this.prisma.$transaction(async tx => {
                const counts: number[] = [];

                for (const rule of TICKET_RE_RANKING_RULES) {
                    const result = await tx.tickets.updateMany({
                        where: getTicketReRankingWhere(rule, now),
                        data: {
                            priority: rule.to,
                            re_priority_at: now,
                        },
                    });
                    counts.push(result.count);
                }

                return counts;
            });

            const updatedCount = results.reduce((total, count) => total + count, 0);
            const ruleResults = TICKET_RE_RANKING_RULES
                .map((rule, index) => `${rule.from}->${rule.to}: ${results[index]}`)
                .join('; ');
            this.logger.log(
                `Completed re-ranking-ticket: ${updatedCount} ticket(s) updated (${ruleResults})`,
            );
        } catch (error) {
            this.logger.error(
                'Failed to run re-ranking-ticket',
                error instanceof Error ? error.stack : String(error),
            );
        } finally {
            this.isRunning = false;
        }
    }
}
