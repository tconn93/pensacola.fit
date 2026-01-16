# ADR-008: Web Frontend with Next.js

## Status: Proposed → Accepted

Date: $(date +%Y-%m-%d)

## Context
User-facing web app required. Core MVP: Auth → Onboard profile → View AI-generated plans.
Mobile parallel (React Native Expo).

## Decision
- **Framework**: Next.js 14 App Router (SSR/SSG/RSC stability > Vite/SPA).
- **UI**: Tailwind CSS + shadcn/ui (accessible components, no MUI/Chakra bloat).
- **Auth**: Firebase JS SDK (email/password → IDToken) → Bearer backend APIs.
- **Data Fetch**: RSC server components → fetch (no client GraphQL/tRPC).
- **State**: Minimal - URLSearchParams or Zustand.
- **Proxy**: Next rewrites → backend:3001 (CORS-free dev).

## Alternatives Considered
| Alt | Pros | Cons |
|----|------|------|
| Remix | Full-stack | Smaller ecosystem |
| Gatsby | Static | No SSR forms |
| Vite+React | Fast dev | Client-only perf |

## Consequences
- **Positive**: SEO, perf (hydration), TypeScript end-to-end.
- **Negative**: RSC learning curve; Firebase vendor (but stable).
- **Neutral**: Extensible to mobile shared logic.

## Follow-up
- PWA manifest.
- i18n if multi-lang."
