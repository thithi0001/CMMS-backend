const MINUTE = 60_000;

export const RATE_LIMITS = {
    default: { limit: 120, ttl: MINUTE },
    auth: { limit: 5, ttl: MINUTE },
    ai: { limit: 10, ttl: MINUTE },
    upload: { limit: 20, ttl: MINUTE },
} as const;
