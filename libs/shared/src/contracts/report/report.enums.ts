export const TimeFrame = {
    DAY: 'day',
    MONTH: 'month',
    QUARTER: 'quarter',
    YEAR: 'year',
} as const;
export type TimeFrame = (typeof TimeFrame)[keyof typeof TimeFrame];