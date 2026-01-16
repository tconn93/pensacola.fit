# ADR-002: Hexagonal (Ports & Adapters) Architecture

## Status
Accepted

## Date
2024-10-01

## Context
Backend must support swapping adapters (e.g., AI providers: OpenAI -> Anthropic; DB: Postgres -> CockroachDB) without core logic changes. Modular monolith for rapid iteration, future microservices path.

## Decision
- **Structure**: src/{modules,adapters,ports}
  - **Modules**: Domain-specific (user, workout, nutrition) with use-cases.
  - **Ports**: Interfaces (e.g., UserRepositoryPort, AIPlanGeneratorPort).
  - **Adapters**: Implementations (PrismaUserAdapter, OpenAIAIAdapter).
- **Core**: Pure functions/use-cases, no direct deps on infra.
- **Dependency Inversion**: Inject ports into use-cases.
- **Initial**: Basic Express for Phase 1, refactor to modules in Phase 2.

## Consequences
- **Positive**: Testable business logic, easy mocking, evolvability.
- **Negative**: Boilerplate; mitigated by code-gen/types.
- **Alternatives**: Clean Architecture (similar), Vertical Slice (too flat for modules).

## References
- PLAN.md System Decomposition