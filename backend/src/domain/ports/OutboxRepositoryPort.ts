/**
 * Outbox repository port for event publishing & processing (Saga pattern, ADR-004/005).
 * Domain-facing abstraction for transactional outbox append + lock/mark.
 * 
 * Ensures exactly-once semantics via DB tx + idempotent BullMQ jobId.
 */
import type { JsonValue } from '@prisma/client/runtime/library';

export type OutboxEventPayload = {
  aggregateId: string;
  type: string; // e.g., 'GENERATE_WORKOUT'
  payload: JsonValue; // Zod-serialized or profile JSON
};

export type OutboxEvent = {
  id: string;
  aggregateId: string;
  type: string;
  payload: unknown;
  status: 'PENDING' | 'PROCESSED' | 'FAILED';
  attempts: number;
};

export interface OutboxRepositoryPort {
  /**
   * Append event to outbox.
   * Returns created event ID.
   */
  save(event: OutboxEventPayload, tx?: unknown): Promise<string>;

  /**
   * Lock & fetch PENDING event by ID (for worker tx).
   */
  findByIdForUpdate(id: string, tx?: unknown): Promise<OutboxEvent | null>;

  /**
   * Mark event as PROCESSED (idempotent).
   */
  markProcessed(id: string, tx?: unknown): Promise<void>;
}