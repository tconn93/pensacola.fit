# ADR-007: Observability with OpenTelemetry

## Status: Accepted

Date: $(date +%Y-%m-%d)

## Context
Post Phase 2.5, dual sagas operational at 100rps. Need traces/metrics/logs for production reliability:
- End-to-end: HTTP → Outbox → BullMQ → OpenAI → Prisma/Redis.
- Metrics: Queue depth, DB QPS, OpenAI latency.
- Alerts: Saga failures >5%.

## Decision
- **Instrumentation**: @opentelemetry/auto-instrumentations-node (Express, HTTP, PG, Redis).
  - Manual spans: SagaHandler.handle(), OpenAI.generate().
- **Exporters**: OTLP/HTTP to OTel Collector.
- **Backend**: Jaeger (traces), Prometheus (metrics), Grafana (dashboards), Pino structured logs.
- **Frontend**: Next.js console + trace propagation (W3C).
- **No vendor-lock**: Open standards.

## Consequences
- **Positive**: Distributed tracing pinpoints saga retries/DB deadlocks.
- **Negative**: +10% CPU init, manual instr for BullMQ/OpenAI.
- **Neutral**: Docker stack scales independently.

## Follow-up
- ADR-008: Frontend Stack (Next.js)."
