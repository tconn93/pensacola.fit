# ADR-010: Production Deployment Strategy

## Status: Proposed → Accepted

Date: 2024-10-XX

## Context
MVP complete. Prod requires reliable, observable, scalable infra. Self-hosted stack (Postgres/Redis/BullMQ) precludes pure serverless.

## Decision
- **Backend**: Fly.io (global anycast, volumes, Machines). Apps: api, worker, db, redis.
- **Web**: Vercel (serverless Next.js optimal).
- **Mobile**: Expo EAS (cloud builds, OTA).
- **Observability**: Grafana Cloud (OTel collector → metrics/traces/logs).
- **CDN/Security**: Cloudflare (WAF, DDoS; later).

## Alternatives
| Option | Pros | Cons |
|--------|------|------|
| AWS EKS | Enterprise | Overkill/cost |
| Render | Simple | No volumes easy |
| Railway | Git-push | Redis limits |
| Supabase | Postgres realtime | No BullMQ |

## Consequences
- **Positive**: Fly scales horizontally (fly scale count); volumes persistent. Grafana OSS→Cloud seamless.
- **Negative**: Ops burden (backups manual initially). Costs ~$50/mo MVP.
- **Neutral**: Multi-vendor (Fly/Firebase/Vercel).

## Risks & Mitigations
- **Migration**: Blue-green (fly deploy --ha=false).
- **Backups**: fly postgres snapshot cron (GitHub Actions).
- **Secrets**: Fly secrets + 1Password integration.

## Follow-up
- Phase 6: Multi-region, auto-scale.
