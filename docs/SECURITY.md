# Security Architecture — Pensacola.Fit

## Overview

Pensacola.Fit processes protected health information (PHI) and personally identifiable information (PII), making security a foundational requirement. This document describes the security controls implemented for GDPR and HIPAA compliance.

---

## Data Encryption

### Data at Rest

- **PostgreSQL databases** are deployed on Fly.io with encrypted volumes. Fly.io uses LUKS (Linux Unified Key Setup) for volume-level encryption at rest.
- **Backups** (Fly.io volume snapshots) are encrypted at rest using the same volume encryption.
- **Firebase Cloud Storage** encrypts uploaded files (progress photos, meal photos, form-check videos) at rest using server-side encryption.

### Data in Transit

- **TLS 1.3** is enforced everywhere:
  - Fly.io edge terminates TLS for backend API traffic (`api.pensacola.fit`)
  - Vercel terminates TLS for the web frontend (`pensacola.fit`)
  - Firebase Auth uses TLS for authentication tokens
  - Stripe webhooks are delivered over TLS with signature verification
- **HSTS** is enforced via the `helmet` middleware (Express.js security headers)

### Sensitive Fields

- **OAuth tokens** (integrations with Apple Health, Google Fit, Garmin, etc.) are encrypted with **AES-256-GCM** before storage in the `Integration.accessToken` field. The encryption key is read from the `ENCRYPTION_KEY` environment variable at runtime and never persisted to disk or logs.
- **Passwords** are handled exclusively by Firebase Auth. Pensacola.Fit never stores raw passwords — Firebase uses bcrypt/scrypt with salted hashes.

---

## Authentication & Authorization

### Authentication

- **Firebase Auth** issues signed JWT ID tokens via client-side SDK (web and mobile).
- Every API request must include a `Bearer <token>` header. The token is verified against Firebase Auth on each request via `authMiddleware`.
- Token verification is enforced for all protected routes. Public routes: `/health`, `/api/auth/signup`, `/api/auth/verify`, `/api/payments/webhook` (signature-verified).

### Authorization

- **Role-based access control (RBAC)** with three roles: `CLIENT`, `COACH`, `ADMIN`.
- The `requireRole()` middleware checks the user's database role on every request that requires elevated privileges.
- Coach-client relationships are verified before coaches can access client data.
- Clients can only access their own data; coaches can only access their assigned clients' data.

---

## Audit Logging

All access to protected health information (PHI) is logged to the `AuditLog` table:

| Logged Action | Trigger |
|---|---|
| `READ_PROGRESS` | Accessing progress data (weight, measurements) |
| `VIEW_CHECKIN` | Viewing weekly check-in data |
| `READ_FOOD_ENTRIES` | Accessing food/nutrition logs |
| `READ_SESSIONS` | Accessing workout session history |
| `VIEW_REPORT` | Viewing weekly reports |
| `DELETE_USER_DATA_REQUESTED` | User or admin initiates data deletion |
| `DELETE_USER_DATA_COMPLETED` | Data deletion cascade completes |
| `RETENTION_CLEANUP` | Weekly data retention purge runs |

AuditLog entries are **append-only** — no UPDATE or DELETE queries are permitted against the AuditLog table anywhere in the codebase. This is enforced by code review policy and verified during security audits.

---

## Data Retention & Deletion

### Retention Policies

| Data Type | Maximum Age | Notes |
|---|---|---|
| Progress, WorkoutSessions, CheckIns | Indefinite (while active) | Core health data |
| FoodEntries, DailyNutritionLogs | 730 days (2 years) | Nutrition history |
| NotificationLogs | 90 days | Transient notifications |
| AuditLogs | 1,095 days (3 years) | Compliance minimum |
| PushTokens (inactive) | 30 days after deactivation | Stale device tokens |
| Invitations | 365 days (1 year) | Expired invitation tokens |
| ConsentRecords | Indefinite | Legal requirement |
| Payments | Indefinite | Financial records |

A BullMQ repeatable job runs **every Sunday at 3:00 AM** to purge expired records.

### Right to Delete (GDPR Article 17)

Users can request deletion of all their data via:
- `POST /api/user/delete-my-data` (self-service, queues a background job)
- `POST /api/admin/delete-user-data` (admin-initiated, immediate execution)

The deletion cascade removes all user data across all models. The User record is **anonymized** rather than deleted (email cleared, profile reset, `isActive: false`). The following are **preserved** for legal compliance:
- AuditLog entries (audit trail)
- Payment records (financial records)
- ConsentRecords (proof of consent)

---

## Key Management

| Key / Secret | Storage | Rotation |
|---|---|---|
| `DATABASE_URL` | Fly.io secrets | On credential reset |
| `FIREBASE_*` credentials | Fly.io secrets | Per Firebase project policy |
| `ENCRYPTION_KEY` | Fly.io secrets | Quarterly rotation recommended |
| `STRIPE_SECRET_KEY` | Fly.io secrets | Per Stripe security policy |
| `REDIS_URL` | Fly.io secrets | On infrastructure change |
| Stripe webhook signing secret | Fly.io secrets | Per Stripe webhook rotation |
| Firebase ID tokens | Client-side (memory only) | 1-hour TTL, auto-refreshed |

All secrets are injected at runtime as environment variables from Fly.io's secret store. They are never committed to version control or included in container images.

---

## API Security

- **Rate limiting**: 100 requests per 15-minute window (express-rate-limit)
- **CORS**: Restricted to known origins (localhost ports, production domains)
- **Helmet**: Security headers (CSP, X-Frame-Options, X-Content-Type-Options, etc.)
- **Body size limit**: 10MB JSON payload limit
- **Input validation**: All request bodies, query params, and URL params validated with Zod schemas
- **Error handling**: Global error handler sanitizes error messages in production (no stack traces leaked)

---

## Infrastructure

| Component | Provider | Security Features |
|---|---|---|
| Backend API | Fly.io | Encrypted volumes, TLS termination, private network |
| Web Frontend | Vercel | TLS, edge network, DDoS protection |
| Database | Fly.io Postgres | Encrypted at rest, private network, connection pooling |
| Auth | Firebase Auth | Managed identity, token signing, password hashing |
| Payments | Stripe | PCI DSS Level 1, tokenized card data |
| Queue / Cache | Upstash Redis | TLS, authentication, private network |
| File Storage | Firebase Storage | Server-side encryption, signed URLs |
| AI Providers | OpenAI / Anthropic / Google | TLS, API key auth, zero data retention policies where available |

---

## Incident Response

For security vulnerabilities or data breaches, contact: **security@pensacola.fit**

Response commitments:
- **Acknowledgment**: Within 24 hours
- **Initial assessment**: Within 72 hours
- **Notification**: Affected users notified within 72 hours of confirmation (GDPR requirement)
- **Post-mortem**: Published within 2 weeks of resolution

---

## Compliance Checklist

- [x] Data encryption at rest (PostgreSQL, volumes, backups)
- [x] Data encryption in transit (TLS 1.3)
- [x] OAuth token encryption (AES-256-GCM)
- [x] Password hashing (Firebase Auth bcrypt/scrypt)
- [x] Token-based authentication on every request
- [x] Role-based access control (CLIENT, COACH, ADMIN)
- [x] Immutable audit trail for PHI access
- [x] Data retention policies with automated cleanup
- [x] Right-to-delete with full cascade deletion
- [x] Consent recording on signup
- [x] Privacy Policy and Terms of Service published
- [x] Rate limiting and security headers
- [x] Input validation on all endpoints
- [x] Error message sanitization in production
