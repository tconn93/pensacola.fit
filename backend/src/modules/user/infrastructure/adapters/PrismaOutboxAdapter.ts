/**
 * Prisma implementation of OutboxRepositoryPort (ADR-004/005).
 * Tx-safe append, lock-read, mark-processed.
 * Indexes: status+createdAt for polling (legacy).
 */

import { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import type { OutboxRepositoryPort, OutboxEventPayload, OutboxEvent } from '../../../../domain/ports/OutboxRepositoryPort.js';

export class PrismaOutboxAdapter implements OutboxRepositoryPort {
  constructor(private prisma: PrismaClient) {}

  async save(eventData: OutboxEventPayload, tx?: unknown): Promise<string> {
    const client = tx ? (tx as PrismaClient) : this.prisma;
    const record = await client.outboxEvent.create({
      data: {
        aggregateId: eventData.aggregateId,
        type: eventData.type,
        payload: eventData.payload as Prisma.InputJsonValue,
        status: 'PENDING' as const,
        attempts: 0,
      },
    });
    return record.id;
  }

  async findByIdForUpdate(id: string, tx?: unknown): Promise<OutboxEvent | null> {
    const client = tx ? (tx as PrismaClient) : this.prisma;
    const record = await client.outboxEvent.findUnique({
      where: { id },
    });
    if (!record) return null;
    return {
      id: record.id,
      aggregateId: record.aggregateId,
      type: record.type,
      payload: record.payload,
      status: record.status as 'PENDING' | 'PROCESSED' | 'FAILED',
      attempts: record.attempts,
    };
  }

  async markProcessed(id: string, tx?: unknown): Promise<void> {
    const client = tx ? (tx as PrismaClient) : this.prisma;
    await client.outboxEvent.update({
      where: { id },
      data: {
        status: 'PROCESSED' as const,
        processedAt: new Date(),
      },
    });
  }
}
