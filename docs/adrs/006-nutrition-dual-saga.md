# ADR-006: Dual Outbox Events for Workout + Nutrition Sagas

## Status
Accepted ## Post-2.3 Review

## Context
Onboarding must trigger personalized workout AND nutrition plans reliably. Single saga risks coupling; parallel independent sagas decouple modules.

## Decision
- OnboardUserUseCase tx: saveProfile + TWO independent OutboxEvents:
  1. type='GENERATE_WORKOUT', aggregateId=userId, payload={profile}
  2. type='GENERATE_NUTRITION', aggregateId=userId, payload={profile} (same)
- /onboard: queue.add BOTH (jobId=event.id idempotent)
- Handlers: module-specific (GenerateWorkoutSagaHandler, GenerateNutritionSagaHandler)
- Clients poll independent endpoints (/workouts/plans, /nutrition/plans)

## Consequences (+)
- Decoupled: Nutrition changes don't affect Workout.
- Parallel: Faster completion (~2x).
- Idempotent: Dupes skipped via status check.
- Observable: Separate BullMQ jobs/logs.

## (-) 
- +1 DB row per onboard (negligible).
- UI polls two endpoints (simple).

## Alternatives Considered
- Single saga orchestrating both: Tightly coupled, saga failure blocks both.
- Separate endpoints/use-cases: Fragments onboarding flow.

## Follow-on
Phase 2.5 impl; monitor queue len per type prod.