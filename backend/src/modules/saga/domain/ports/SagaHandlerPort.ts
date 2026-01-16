/**
 * Domain port for saga event handlers (ADR-005).
 * Infra handlers impl this; extensible via map.get(type).
 * Tx-orchestrated: handler runs within worker tx.
 */

import type { PrismaClient } from '@prisma/client';
import type { OutboxEvent } from '../../../../domain/ports/OutboxRepositoryPort.js';

export type OutboxEventData = Pick<OutboxEvent, 'aggregateId' | 'type' | 'payload'>;

export interface SagaHandlerPort {
  handle(eventData: OutboxEventData, tx: PrismaClient): Promise<void>;
}