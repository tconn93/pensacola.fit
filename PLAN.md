# Phase 5: Production Deployment & Hardening

## Overview
Transition MVP to production environments. Focus: Reliability, observability, security compliance. Deploy backend stack (Fly.io), web (Vercel), mobile (EAS/App Stores). Enable push notifications. Establish CI/CD pipelines.

**Guardrails**: Zero-downtime deploys, secrets rotation, audit logs. Scale horizontally (workers). Compliance: SOC2 basics (secrets, encryption).

## Decomposition
### 5.1 Backend Production (Fly.io)
- Docker Compose → Fly.io Apps (postgres vol, redis, backend workers).
- Observability: OTel → Jaeger/Grafana Cloud.
- Secrets: Fly secrets (DB creds, OpenAI key).

### 5.2 Web Frontend (Vercel)
- Vercel prod deploy (env: prod Firebase, backend URL).
- Custom domain + HTTPS.

### 5.3 Mobile Production (EAS)
- EAS production builds (secrets: Firebase prod config).
- Submit: TestFlight/Internal → App Review.
- Expo Updates for OTA.

### 5.4 Cross-Cutting Productionization
- Push Notifications: Expo + backend /notifications/subscribe.
- Monitoring: Grafana dashboards, alerts (Prometheus).
- CI/CD: GitHub Actions (turbo monorepo?).
- Tests: E2E Prod stubs.

## Architectural Blueprint
**Deployment Topology**:
```
Users → CDN (Cloudflare?) → Web/Mobile Clients
Clients → Firebase Auth → Backend APIs (Fly)
Backend: Postgres (ACID), Redis (Saga Queue), BullMQ Workers, OpenAI.
Observability: OTel → Grafana Cloud (Metrics/Traces/Logs).
```
**Data Models**: Per OpenAPI v1.
**API Specs**: Unchanged; prod baseURL env.

**Scalability**: BullMQ scales workers; Postgres read replicas later.
**Availability**: 99.5% SLAs; health checks.
**Security**: mTLS internal? OAuth scopes later.

## ADRs
- New: 010-flyio-deployment.md (self-hosted stack).
- Update: Secrets mgmt (1Password/Vault?).

## Success Criteria
- Prod URLs live: web.vercel.app, mobile QR/App Stores.
- E2E: Signup → Onboard → Plans (sagas) → Push notif.
- Monitoring: Jaeger traces, Grafana dashboards.
- Load: 100 concurrent users (local Artillery).

## Risk Mitigation
- **Vendor Lock**: Multi-cloud egress (Cloudflare Workers?).
- **Costs**: OpenAI quotas, Fly volumes.
- **SPOF**: DB backups (pg_dump cron), Redis persistence.
- **Tech Debt**: Detox E2E, Reanimated polish.
