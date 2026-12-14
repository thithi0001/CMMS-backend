import { randomUUID } from 'node:crypto';
import type { JwtPayload } from '../types/jwt-payload';

export interface EventActor {
  id: number;
  employeeId: number;
  code: string;
  role: JwtPayload['roleCode'];
}

export interface EventEnvelope<T = unknown> {
  eventId: string;
  correlationId: string;
  type: string;
  source: string;
  occurredAt: string;
  actor?: EventActor;
  data: T;
}

export function buildEvent<T>(params: {
  type: string;
  source: string;
  data: T;
  actor?: JwtPayload;
  correlationId?: string;
}): EventEnvelope<T> {
  return {
    eventId: randomUUID(),
    correlationId: params.correlationId ?? randomUUID(),
    type: params.type,
    source: params.source,
    occurredAt: new Date().toISOString(),
    actor: params.actor && {
      id: params.actor.sub,
      employeeId: params.actor.employeeId,
      code: params.actor.username,
      role: params.actor.roleCode,
    },
    data: params.data,
  };
}
