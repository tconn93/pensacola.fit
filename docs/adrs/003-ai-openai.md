# ADR-003: Use OpenAI GPT-4o-mini for AI Plan Generation

## Status
Accepted

## Date
2024-10-01

## Context
Personalized workout/meal plans based on user profile (age, goals, level). Need cost-effective (<$0.01/plan), reliable LLM with structured output.

## Decision
- **Provider**: OpenAI GPT-4o-mini (fast, cheap ~$0.15/1M tokens).
- **Adapter**: openai npm package, streaming for long plans.
- **Prompts**: System prompt + user profile → JSON plans (exercises[], schedule{}).
- **Fallback**: Cached templates if API fails/rate-limit.
- **Caching**: Redis key=\\'user:{id}:workout-plan\\', TTL=7d.
- **Monitoring**: OTEL spans for latency/cost.

## Consequences
- **Positive**: High quality, easy integration.
- **Negative**: Vendor dependency, costs scale with users; mitigate batching/caching.
- **Alternatives**: Anthropic Claude (more expensive), local Llama (latency/infra).

## References
- PLAN.md AI Adapter