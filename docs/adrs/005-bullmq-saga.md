# ADR-005: BullMQ + Redis for Reliable Outbox Saga Processing

## Status
Accepted ## Nov 2023

## Context
Extend ADR-004: Reliable processing of OutboxEvent.PENDING without DB polling load or duplicate execution at scale.

## Decision
- BullMQ queue 'saga' backed by Redis.
- Post-tx: sagaQueue.add('process', {outboxEventId}, {jobId: event.id, attempts:5, backoff:'exponential'})
- Worker processor: Prisma tx(SELECT FOR UPDATE status='PENDING') → SagaHandler.handle(payload, tx) → UPDATE status='PROCESSED'
- Caching: Adapters layer Redis (transparent).

## Consequences (+)
- Retries/DLQ/monitoring native.
- Zero DB poll contention.
## (-)
- Redis dependency (docker/prod).

## Infra
docker-compose.yml:
  redis:
    image: redis:7-alpine
    ports: [6379]

npm i bullmq @bullmq/pro  # pro optional UI

## Ports
interface SagaHandlerPort {
  handle(eventData: {aggregateId: string, payload: any}, tx: Prisma.TransactionClient): Promise<void>
}