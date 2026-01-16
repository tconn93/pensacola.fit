# ADR-001: Use PostgreSQL as Primary Database

## Status
Accepted

## Date
2024-10-01 (initial implementation)

## Context
The application requires a reliable, ACID-compliant database for storing user profiles, workout sessions, progress logs, and generated plans. Relational integrity is crucial due to one-to-many relationships (User -> Plans -> Sessions). Scalability to 10K users demands efficient querying with indexes. Future features may include vector search for recommendations.

## Decision
- **Primary DB**: PostgreSQL 16 (via Docker locally, AWS RDS prod).
- **ORM**: Prisma for schema management, migrations, type-safe queries.
- **Caching**: Redis for session data, plan caching (TTL 24h).
- **Schema**: Normalized models as per PLAN.md (User, WorkoutPlan, etc.).
- **Migrations**: Prisma Migrate for dev/prod sync.
- **Backup**: Logical dumps, point-in-time recovery.

## Consequences
- **Positive**: Strong consistency, full-text search, JSONB for flexible profiles/plans.
- **Negative**: Operational overhead (backups, scaling); mitigated by managed services.
- **Alternatives Considered**: MongoDB (rejected: no ACID joins), DynamoDB (rejected: vendor lock).

## References
- PLAN.md Data Models