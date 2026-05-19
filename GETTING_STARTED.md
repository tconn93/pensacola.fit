# Pensacola.Fit — Getting Started Guide

**Last updated**: 2026-05-19

## Overview

Pensacola.Fit is a full-stack TypeScript fitness coaching platform. Three packages in one monorepo:

| Package | Tech | Purpose |
|---------|------|---------|
| `backend/` | Express.js + Prisma + BullMQ | REST API, AI generation, Stripe, FCM |
| `frontend-web/` | Next.js 14 + Tailwind + shadcn-style | Coach web dashboard |
| `mobile/` | Expo (React Native) + NativeWind | Client mobile app (iOS + Android) |

**External services required**: Firebase (auth + storage), PostgreSQL, Redis, Stripe, AI provider (OpenAI / Anthropic / Google).

---

## 1. Prerequisites

### Required software

| Tool | Version | Check |
|------|---------|-------|
| **Node.js** | 20+ | `node --version` |
| **npm** | 10+ | `npm --version` |
| **Docker** (optional) | 24+ | `docker --version` |
| **Git** | any | `git --version` |

### Required accounts

- **Firebase** — Authentication + Storage + Cloud Messaging. Free tier (Spark plan) is enough for development.
- **Stripe** — Payment processing. Test mode for development (no real charges).
- **AI provider** — At least one of: OpenAI, Anthropic, or Google AI Studio. Free credits available on signup.
- **Expo account** (mobile only) — Free. Needed for EAS builds and push notifications.

---

## 2. Clone & Install

```bash
# Clone the repo
git clone <your-repo-url> pensacola-fit
cd pensacola-fit

# Install all packages (3 package.jsons)
cd backend && npm install && cd ..
cd frontend-web && npm install && cd ..
cd mobile && npm install && cd ..
```

---

## 3. Firebase Setup

### 3.1 Create a Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project** → name it (e.g., `pensacola-fit-dev`)
3. Enable Google Analytics (optional but recommended)

### 3.2 Enable Authentication

1. Go to **Build → Authentication → Sign-in method**
2. Click **Email/Password** → toggle **Enable** → Save

### 3.3 Register your apps

**Web app (for frontend-web):**
1. **Project settings → General → Your apps → Add app → Web**
2. Register a nickname (e.g., `Pensacola.Fit Web`)
3. Copy the `firebaseConfig` object — you'll use these values:
   - `apiKey` → `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `authDomain` → `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `projectId` → `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `storageBucket` → `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `messagingSenderId` → `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `appId` → `NEXT_PUBLIC_FIREBASE_APP_ID`

**Android app (for mobile):**
1. **Add app → Android**
2. Package name: `com.pensacola.fit` (or your own)
3. Download `google-services.json`
4. Place it in `mobile/` directory

**iOS app (for mobile):**
1. **Add app → iOS**
2. Bundle ID: `com.pensacola.fit` (or your own)
3. Download `GoogleService-Info.plist`
4. Place it in `mobile/` directory

### 3.4 Generate service account key (for backend)

1. **Project settings → Service accounts**
2. Click **Generate new private key** → download the JSON file
3. Extract these 3 values from the JSON:
   - `project_id` → `FIREBASE_PROJECT_ID`
   - `private_key` → `FIREBASE_PRIVATE_KEY`
   - `client_email` → `FIREBASE_CLIENT_EMAIL`

### 3.5 Set up Firebase Storage (for photo/video uploads)

1. Go to **Build → Storage → Get started**
2. Start in production mode (or test mode for dev)
3. Set security rules:
   ```
   rules_version = '2';
   service firebase.storage {
     match /b/{bucket}/o {
       match /{allPaths=**} {
         allow read: if true;
         allow write: if request.auth != null;
       }
     }
   }
   ```

### 3.6 Enable Cloud Messaging (optional — for push notifications)

1. Go to **Build → Cloud Messaging**
2. The server key is auto-generated — the Admin SDK uses the service account, so no extra config needed
3. Push notifications are controlled by the `PUSH_NOTIFY` env var (set to `true` when ready)

---

## 4. Stripe Setup

### 4.1 Create a Stripe account

1. Go to [dashboard.stripe.com](https://dashboard.stripe.com)
2. Sign up — use **test mode** for development (toggle in the dashboard sidebar)

### 4.2 Get your API keys

1. **Developers → API keys**
2. Copy **Secret key** (`sk_test_...`) → `STRIPE_SECRET_KEY`

### 4.3 Create products and prices

1. Go to **Products → Add product**
2. Create 3 products (they can be one-time or recurring):

| Product | Recommended price | Type |
|---------|-------------------|------|
| Starter | $29/month | Recurring |
| Pro | $79/month | Recurring |
| Studio | $199/month | Recurring |

3. After creating each product, copy the **Price ID** (starts with `price_...`):
   - Starter Price ID → `STRIPE_PRICE_STARTER`
   - Pro Price ID → `STRIPE_PRICE_PRO`
   - Studio Price ID → `STRIPE_PRICE_STUDIO`

### 4.4 Set up webhooks (for production)

1. **Developers → Webhooks → Add endpoint**
2. Endpoint URL: `https://api.yourdomain.com/api/payments/webhook`
3. Events to listen for:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.paid`
   - `invoice.payment_failed`
4. Copy the **Signing secret** (`whsec_...`) → `STRIPE_WEBHOOK_SECRET`

**For local development**: Install the [Stripe CLI](https://stripe.com/docs/stripe-cli) and run:
```bash
stripe listen --forward-to localhost:3001/api/payments/webhook
```
Use the webhook signing secret it prints out.

---

## 5. AI Provider Setup

You need at least one AI provider. The platform supports 3:

### OpenAI
1. Go to [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Create an API key → `OPENAI_API_KEY`
3. Recommended model: `gpt-4o-mini` (cheap, fast)
4. Set `AI_PROVIDER=openai`

### Anthropic
1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Create an API key → `ANTHROPIC_API_KEY`
3. Recommended model: `claude-sonnet-4-6`
4. Set `AI_PROVIDER=anthropic`

### Google AI Studio
1. Go to [aistudio.google.com](https://aistudio.google.com)
2. Get an API key → `GOOGLE_AI_API_KEY`
3. Recommended model: `gemini-2.0-flash`
4. Set `AI_PROVIDER=google`

---

## 6. Environment Variables

### 6.1 Backend

Copy the example file and fill in your values:

```bash
cd backend
cp ../.env.example .env
```

**`backend/.env`:**
```bash
# ── Required ──────────────────────
DATABASE_URL=postgresql://postgres:password@localhost:5432/pensacola_fit?schema=public
REDIS_URL=redis://localhost:6379
FIREBASE_PROJECT_ID=pensacola-fit-dev
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_KEY\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@project.iam.gserviceaccount.com
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...                                  # or ANTHROPIC_API_KEY or GOOGLE_AI_API_KEY

# ── Optional (but recommended) ────
AI_MODEL=gpt-4o-mini
ANTHROPIC_API_KEY=sk-ant-...                          # if using Anthropic
GOOGLE_AI_API_KEY=...                                  # if using Google
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_STARTER=price_...
STRIPE_PRICE_PRO=price_...
STRIPE_PRICE_STUDIO=price_...
PUSH_NOTIFY=false                                      # set to true when ready for push notifications
PORT=3001
LOG_LEVEL=info
```

### 6.2 Frontend Web

```bash
cd frontend-web
cp ../.env.example .env.local
```

**`frontend-web/.env.local`:**
```bash
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=pensacola-fit-dev
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
```

The `NEXT_PUBLIC_` prefix makes these available in the browser bundle.

### 6.3 Mobile

```bash
cd mobile
cp ../.env.example .env
```

**`mobile/.env`:**
```bash
EXPO_PUBLIC_FIREBASE_API_KEY=AIza...
EXPO_PUBLIC_BACKEND_URL=http://localhost:3001
```

---

## 7. Database Setup

### Option A: Docker (recommended for local dev)

Start PostgreSQL and Redis with Docker Compose:

```bash
# From project root
docker compose up -d postgres redis
```

This starts PostgreSQL (port 5432) and Redis (port 6379) in the background.

To also start the observability stack (Jaeger, Prometheus, Grafana):

```bash
docker compose up -d
```

- Grafana: http://localhost:3002 (admin / admin)
- Jaeger: http://localhost:16686
- Prometheus: http://localhost:9090

### Option B: Local installation

Install PostgreSQL 16+ and Redis 7+ natively. Create a database named `pensacola_fit`.

### Run migrations

```bash
cd backend

# Generate Prisma client
npx prisma generate

# Push schema to the database (dev)
npx prisma db push

# Or create a migration (production)
npx prisma migrate dev --name init
```

### Seed the database

Seed populates the exercise library (1,000+ exercises), pre-made habits (24), assessment templates (4), and program templates (30):

```bash
cd backend
npm run db:seed
```

This is safe to run multiple times — it's idempotent (deletes existing seed data first).

### Reset database

To start fresh:

```bash
cd backend
npx prisma migrate reset    # Drops all tables, re-runs migrations, re-seeds
```

---

## 8. Running the App

### 8.1 Backend API

```bash
cd backend
npm run dev
```

**Starts on**: http://localhost:3001
**Health check**: http://localhost:3001/health

The backend starts:
- Express API server
- BullMQ saga worker (AI plan generation)
- BullMQ motivational scheduler (hourly)
- BullMQ data retention worker (weekly)

### 8.2 Frontend Web (Coach Dashboard)

```bash
cd frontend-web
npm run dev
```

**Starts on**: http://localhost:3000
**Login page**: http://localhost:3000/auth/login
**Dashboard**: http://localhost:3000/dashboard

### 8.3 Mobile App (Client Experience)

```bash
cd mobile
npx expo start
```

This opens Expo CLI. From here:
- Press `a` to open on Android emulator
- Press `i` to open on iOS simulator
- Scan the QR code with Expo Go (Android) or Camera app (iOS)

**For push notification testing on iOS**: You must build with EAS or use a physical device — the simulator doesn't support push notifications.

---

## 9. First User Flow

### 9.1 Create a coach account

1. Go to http://localhost:3000
2. Click **Sign Up**
3. Register with an email and password
4. Check the consent checkboxes (Terms, Privacy, Data Processing)
5. Click **Sign Up**

**First coach workaround**: By default, new users get the `CLIENT` role. To promote yourself to COACH:

```bash
cd backend
# Connect to your database and update the role
npx prisma studio
```

In Prisma Studio:
1. Find your user in the `User` table
2. Change `role` from `CLIENT` to `COACH`
3. Save

### 9.2 Set up your gym

1. Log in as a coach
2. Go to **Settings → Gym**
3. Create your gym (name, address, etc.)
4. Note: Your user will be automatically linked to this gym

### 9.3 Configure white-label branding

1. Go to **Settings → Branding**
2. Set:
   - App name (what clients see)
   - Primary / Secondary / Accent colors
   - Logo and splash screen (optional)
   - Branding tier: Pro or Studio
3. The live preview updates in real time

### 9.4 Invite your first client

1. Go to **Clients → Invite Client**
2. Enter their email (or leave blank for a generic link)
3. Add a personal message (optional)
4. Set the link expiry
5. Click **Generate Invite Link**
6. Copy the link and send it to your client

### 9.5 Client signup flow

1. Client opens the invite link: `http://localhost:3000/auth/signup?invite=<token>`
2. They see your gym branding, your name, and your message
3. They fill in their email (pre-filled if you specified it) and password
4. They accept the consent checkboxes
5. On signup, they're automatically linked to you as their coach
6. They're redirected to the onboarding page to complete their profile (age, weight, goals, fitness level)
7. AI generates their first workout and meal plan (via saga)
8. They land on the mobile home screen with their "Things To Do" for today

---

## 10. Running Tests

### Backend tests

```bash
cd backend
npm test                    # Run all tests (vitest)
npm run test:coverage       # With coverage report
```

### Frontend E2E tests

```bash
cd frontend-web

# Make sure the backend is running at localhost:3001
npm run test:e2e            # Run all Playwright tests
npm run test:e2e:ui         # Interactive UI mode
npm run test:e2e:report     # View HTML test report
```

Playwright tests cover:
- Public pages (landing, login, signup)
- Dashboard auth protection (all 14 routes)
- Login form validation and interaction
- Accessibility, navigation, and visual consistency

### Mobile tests

```bash
cd mobile
npm test                    # Jest test runner
```

---

## 11. Production Deployment

The project is configured for production deployment via:

| Component | Platform | Configuration |
|-----------|----------|---------------|
| Backend API + Worker | Fly.io | `fly.toml`, `backend/Dockerfile.prod` |
| Frontend Web | Vercel | `frontend-web/vercel.json` |
| Mobile App | Expo EAS | `mobile/eas.json` |
| Database | Fly.io (managed Postgres) | Fly volumes |
| Observability | Grafana Cloud | OTel via Docker Compose |

See `TODO.md` for the full GO LIVE checklist.

### Quick production steps

```bash
# Backend
cd backend
flyctl launch
flyctl secrets set DATABASE_URL=... REDIS_URL=... ...
flyctl deploy

# Web
cd frontend-web
vercel --prod

# Mobile
cd mobile
eas build --platform all --profile production
eas submit --platform ios   # TestFlight
eas submit --platform android  # Play Store Internal
```

---

## 12. Architecture at a Glance

```
mobile (Expo/React Native)
    │
    ├── Firebase Auth (client)
    ├── Expo Notifications (push tokens)
    └── HTTP ──────────────────┐
                               │
frontend-web (Next.js)        │
    │                         │
    ├── Firebase Auth (client)│
    └── HTTP ─────────────────┤
                               ▼
backend (Express.js) ─────────────────────────────────
    │         │          │           │         │
    │         │          │           │         │
    ▼         ▼          ▼           ▼         ▼
PostgreSQL  Redis    Firebase    Stripe    AI SDK
(Prisma)   (BullMQ)  Admin      (payments) (OpenAI/
                    (auth+                Anthropic/
                     storage+             Google)
                     FCM)
```

The backend follows **hexagonal (ports & adapters) architecture**:
- `src/modules/<name>/domain/ports/` — interfaces
- `src/modules/<name>/infrastructure/adapters/` — implementations
- `src/modules/<name>/presentation/routes.ts` — Express routes
- `src/infrastructure/` — shared services (AI provider, Stripe, FCM, etc.)

**Route modules** (21 total):
`user`, `branding`, `workout`, `exercise`, `nutrition`, `habit`,
`messaging`, `calendar`, `payment`, `challenge`, `progress`,
`integration`, `notification`, `ai-builder`, `invitation`,
`community`, `wod`, `reaction`, `badge`, `video`,
`assessment`, `export`, `consent`

---

## 13. Feature Flags

| Env Var | Default | What it controls |
|---------|---------|-----------------|
| `PUSH_NOTIFY` | `false` | When `true`, real FCM/APNs push notifications are sent. When `false` (or unset), notifications are logged to DB only — safe for development. |
| `AI_PROVIDER` | `openai` | Which AI provider to use. Options: `openai`, `anthropic`, `google`. |
| `AI_MODEL` | (provider default) | Override the specific model. E.g., `gpt-4o`, `claude-opus-4-7`, `gemini-2.0-flash`. |
| `LOG_LEVEL` | `info` | Pino log level. Set to `debug` for verbose output during development. |

---

## 14. Common Issues

### "DATABASE_URL not found"
The `.env` file must be in the `backend/` directory, not the project root. Run `cp ../.env.example .env` from within `backend/`.

### "Firebase Admin not initialized"
Check that `FIREBASE_PRIVATE_KEY` includes the literal `\n` characters. The env var should have actual newlines or escaped `\n`. The server.ts handles both formats.

### "Prisma client not generated"
Run `npx prisma generate` in the `backend/` directory after any schema changes.

### "Push notifications not working on iOS simulator"
The iOS simulator doesn't support push notifications. Test on a physical device or use the Android emulator.

### "Could not resolve `@/...`" in frontend
The frontend uses path aliases. Make sure `frontend-web/tsconfig.json` has `"paths": { "@/*": ["./src/*"] }`.

### "expo-notifications not available"
Run `npx expo install expo-notifications expo-device` in the `mobile/` directory. EAS builds include these automatically.

---

## 15. Useful Commands Quick Reference

```bash
# Start everything
docker compose up -d postgres redis    # Database + Redis
cd backend && npm run dev              # API server (3001)
cd frontend-web && npm run dev         # Web dashboard (3000)
cd mobile && npx expo start            # Mobile app (Expo Go)

# Database
cd backend
npx prisma studio                      # Visual DB browser
npx prisma db push                     # Push schema changes (dev)
npx prisma migrate dev                 # Create + apply migration
npx prisma generate                    # Regenerate Prisma client
npm run db:seed                        # Re-seed all data

# Testing
cd backend && npm test                          # Backend unit tests
cd frontend-web && npm run test:e2e             # Frontend E2E tests
cd frontend-web && npm run test:e2e:ui          # E2E interactive mode

# TypeScript checking
cd backend && npx tsc --noEmit
cd frontend-web && npx tsc --noEmit
cd mobile && npx tsc --noEmit

# Building for production
cd backend && npm run build             # Compile TypeScript
cd frontend-web && npm run build        # Next.js production build
cd mobile && eas build --platform all   # EAS production build
```

---

## Next Steps

1. Follow the **First User Flow** (section 9) to create your coach account
2. Set up your gym and branding in Settings
3. Invite a test client and walk through their experience
4. Try the AI Builder to generate a workout plan
5. Check the [TODO.md](TODO.md) for the GO LIVE checklist
6. Read the [PLAN.md](PLAN.md) for the full product specification
7. Check [docs/SECURITY.md](docs/SECURITY.md) for security architecture
