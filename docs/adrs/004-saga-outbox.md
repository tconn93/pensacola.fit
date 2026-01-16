# ADR-004: Saga Pattern with Outbox for Distributed Consistency

## Status
Accepted

## Context
Phase 2 introduces asynchronous operations, e.g., User Onboarding:
1. ACID transaction: Update User.profile.
2. External call: OpenAI for workout/meal plans.
3. Insert generated plans (DB write).
4. Send notification (Firebase).

Failure in steps 2-4 must not corrupt User data; retries needed. 2PC unavailable in Node/Prisma.

## Decision
Implement **Saga Orchestration via Outbox Pattern**:
- **Outbox Table**: `prisma.model OutboxEvent { id, aggregateId (userId), type ('PLAN_GENERATION'), payload Json, status ('PENDING'|'PROCESSED'|'FAILED'), attempts Int, createdAt }`
- **Transactional Publish**: In use-case, `$transaction([updateUser, createOutboxEvent])`.
- **Saga Processor**: Dedicated service (cron/poller every 10s): Lock/select PENDING, process (AI → insert plans → notify), update status.
- **Fallback**: Dead-letter queue after 5 attempts; manual intervention.
- **Idempotency**: Events unique by aggregateId+type.

Ports: `OutboxRepositoryPort`, `PlanGeneratorPort`, `NotificationPort`.

## Consequences
- **Positive**: Eventual consistency without distributed tx; observable via OTEL spans.
- **Negative**: Eventual (not immediate) plans; added DB table/poller complexity.
- **Mitigation**: Cache plans in Redis; UI polls for plans.

## Alternatives Considered
- Nested transactions: Fails on external calls.
- Message Queue (Kafka/Rabbit): Overkill for monolith; adds infra.