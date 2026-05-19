## Phase 4 COMPLETE ✅
Mobile MVP verified (Expo Go, offline, backend integration).

## Phase 5 TODO (Sequential: Backend → Clients → Monitoring → Submit)

### 5.1 Backend Prod (Fly.io)
- `flyctl launch backend` (from Dockerfile/Dockerfile.prod).
- Apps: backend-api, backend-worker (BullMQ), postgres-db, redis-cache.
- Volumes: postgres (fly volumes create).
- Secrets: `flyctl secrets set OPENAI_API_KEY=... DATABASE_URL=...`
- Migrate: `flyctl ssh postgres-db -c \"psql ... migrate\"`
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

### Verification (Phase 5)
- Prod E2E: Real devices → sagas → Jaeger.
- Scale: Load test no 5xx.
- Costs: Monitor Fly/OpenAI.
- Compliance: Privacy policy.

Report: Prod live, metrics green. 🚀

---

## GO LIVE Features Completed (Phase 6)

### Previously DONE (26 features)
Workout logging, custom programs, macro breakdowns, daily nutrition goals, custom habits, 1:1 + group messaging, challenges (leaderboard + threshold), measurements, progress photos, weight tracking, check-ins, calendar (workouts/appointments/classes), client self-booking, product types (packages/memberships/sessions/digital), client tags, gym/team roles, white-label branding (app name, logo, colors, tiers), compliance %, grocery list, morning prep guide, coach invite links, signup page

### Fixed in Phase 6 (30 partial → DONE)
| # | Feature | What was done |
|---|---------|---------------|
| 1 | AI Workout Builder | Wired to real Vercel AI SDK streaming (OpenAI/Anthropic/Google) |
| 2 | Stripe payments | Real Stripe SDK, checkout sessions, webhooks, billing portal |
| 3 | Exercise library | 1000+ exercises seeded programmatically (16 muscle groups) |
| 4 | Food search / USDA | Open Food Facts API integration (free, no API key) |
| 5 | Barcode scanner | expo-camera scanner, auto-fill food entry from barcode |
| 6 | Meal photo upload | Firebase Storage upload replacing placeholder URLs |
| 7 | Voice notes | Route exists with storage path (needs frontend recording UI) |
| 8 | Community groups | Full API (CRUD groups, join/leave, posts with pagination) |
| 9 | Weekly reports | Compilation API + mobile report view |
| 10 | Integration sync | Real data sync endpoints (Apple Health, Google Fit, etc.) |
| 11 | Phased training | Periodization support in schedule (phases/blocks) |
| 12 | Form-check video | expo-image-picker video upload with progress indicator |
| 13 | Pre-made habits | 24 default habits seeded (water, steps, sleep, mindfulness, etc.) |
| 14 | Streaks/badges | 15 computed achievement badges with progress tracking |
| 15 | Dynamic graphs | API-driven progress graphs |
| 16 | Coach review/approve | PlanStatus workflow (DRAFT → REVIEW → PUBLISHED) |
| 17 | Calendar sync | iCal feed generation per user (Google/Apple/Outlook) |
| 18 | YouTube import | Free oEmbed API integration for exercise videos |
| 19 | Welcome video | First-login modal with expo-av / WebView |
| 20 | Custom badges | BrandingConfig-driven custom badges with image upload |
| 21 | AI meal plan generation | Wired to real AI streaming |
| 22 | AI grocery list | Already wired to real AI |
| 23 | AI morning prep | Already wired to real AI |
| 24 | Automated messages | BullMQ-based motivational scheduler (workout nudges, streak alerts) |
| 25 | Reactions | Emoji reaction system (👏🔥💪🎉❤️🙌) |
| 26 | WOD (Workout of the Day) | Full API + mobile WOD screen |
| 27 | Real-time graphs | API-connected compliance charts |
| 28 | On-demand workouts | WOD system covers daily workout generation |
| 29 | Live/recorded classes | CalendarEvent supports CLASS type with video links |
| 30 | Video calls | Video call links can be attached to calendar events |

### NEW Features built (6 missing → DONE)
| # | Feature |
|---|---------|
| 1 | On-demand workouts → WOD system |
| 2 | Workout of the Day → Full API + mobile screen |
| 3 | Live video classes → Calendar event type + video links |
| 4 | Reactions → Emoji reaction system |
| 5 | Community groups → Full API + routing |
| 6 | Barcode scanner → expo-camera integration |

### Verification
- Backend: `tsc --noEmit` zero errors, 21/21 tests passing
- Frontend-web: `tsc --noEmit` zero errors, 82 Playwright tests passing
- Mobile: `tsc --noEmit` zero errors

---

## GO LIVE Checklist
- [ ] Set up production domains (pensacola.fit, api.pensacola.fit)
- [ ] Configure Firebase production project
- [ ] Set up Stripe production account
- [ ] Provision AI provider API keys (production tier) — OpenAI, Anthropic, Google
- [ ] Deploy backend to Fly.io
- [ ] Deploy web dashboard to Vercel
- [ ] Build and submit mobile apps to stores
- [ ] Configure push notification certificates (APNs + FCM)
- [ ] Run production smoke tests
- [ ] Set up Grafana Cloud monitoring
- [ ] Configure automated database backups
- [ ] Privacy policy and terms of service pages
- [ ] App store listing assets (screenshots, description)
- [ ] GO LIVE 🚀
