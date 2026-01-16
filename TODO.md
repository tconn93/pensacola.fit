## Phase 4 COMPLETE ✅
Mobile MVP verified (Expo Go, offline, backend integration).

## Phase 5 TODO (Sequential: Backend → Clients → Monitoring → Submit)

### 5.1 Backend Prod (Fly.io)
- `flyctl launch backend` (from Dockerfile/Dockerfile.prod?).
- Apps: backend-api, backend-worker (BullMQ), postgres-db, redis-cache.
- Volumes: postgres (fly volumes create).
- Secrets: `flyctl secrets set OPENAI_API_KEY=... DATABASE_URL=...`
- Migrate: `flyctl ssh postgres-db -c \"psql ... migrate\"`
- docker-compose.prod.yml? Or fly.toml multi-app.
- Deploy: `flyctl deploy`.
- Env: NODE_ENV=production, OTEL_EXPORTER_OTLP_ENDPOINT=grafana-cloud.

### 5.2 Web Prod (Vercel)
- vercel.com/project/import → prod env (FIREBASE_*, BACKEND_URL).
- Deploy: git push → auto.
- Domain: vercel.app → pensacola.fit (DNS).

### 5.3 Mobile Prod (EAS)
- mobile/eas.json: production profile (no devClient).
- Secrets: `eas secret:create --name GOOGLE_SERVICES --scope project` (prod json).
- Build: `eas build --platform all --profile production`.
- Submit: `eas submit --platform ios` (TestFlight), android (Internal).
- Updates: `eas update`.

### 5.4 Features: Push Notifs
- Mobile: Expo Notifications setup (app.json plugins).
- Flows: Onboard → get Expo token → POST /notifications/subscribe.
- Backend: /notifications/subscribe → store FCM? (Prisma).

### 5.5 Polish & Tests
- Mobile: Reanimated transitions (login→onboard).
- Detox E2E: `detox test` (setup).
- Backend: Artillery load test (100users).

### 5.6 Monitoring
- Grafana Cloud: Invite, exporter.
- Dashboards: BullMQ, Node, Postgres.
- Alerts: CPU>80%, Saga backlog>100.

### 5.7 CI/CD
- .github/workflows: turbo? Or separate (backend CI, mobile EAS).
- Tests: jest + playwright + detox.

### Verification (Phase 5)
- Prod E2E: Real devices → sagas → Jaeger.
- Scale: Load test no 5xx.
- Costs: Monitor Fly/OpenAI.
- Compliance: Privacy policy.

Report: Prod live, metrics green. 🚀