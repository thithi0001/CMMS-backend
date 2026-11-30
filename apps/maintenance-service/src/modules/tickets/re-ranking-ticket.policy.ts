import { Priority } from '@app/shared';
import { Prisma } from '../../prisma/generated/client';

export interface TicketReRankingRule {
    from: Priority;
    to: Priority;
    unconfirmedAfterHours: number;
    confirmedUnresolvedAfterHours: number;
}

export const TICKET_RE_RANKING_RULES: readonly TicketReRankingRule[] = [
    {
        from: Priority.LOW,
        to: Priority.MEDIUM,
        unconfirmedAfterHours: 72,
        confirmedUnresolvedAfterHours: 48,
    },
    {
        from: Priority.MEDIUM,
        to: Priority.HIGH,
        unconfirmedAfterHours: 48,
        confirmedUnresolvedAfterHours: 24,
    },
];

function hoursBefore(date: Date, hours: number): Date {
    return new Date(date.getTime() - hours * 60 * 60 * 1000);
}

export function getTicketReRankingWhere(
    rule: TicketReRankingRule,
    now: Date,
): Prisma.ticketsWhereInput {
    return {
        priority: rule.from,
        OR: [
            {
                is_confirmed: false,
                re_priority_at: {
                    lte: hoursBefore(now, rule.unconfirmedAfterHours),
                },
            },
            {
                is_confirmed: true,
                is_resolved: false,
                re_priority_at: {
                    lte: hoursBefore(now, rule.confirmedUnresolvedAfterHours),
                },
            },
        ],
    };
}
