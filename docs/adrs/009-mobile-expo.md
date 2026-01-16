# ADR-009: Cross-Platform Mobile App with React Native + Expo

## Status: Accepted

Date: 2024-10-01

## Context
Parity across platforms: Web (Next.js) → Mobile. Core MVP: Auth → Onboard → Dashboard (Workout/Nutrition plans).
Users expect native mobile experience. Future: Push notifications, offline sync.

## Decision
- **Framework**: React Native + Expo (managed workflow). OTA updates, Expo Go dev.
- **UI/Styling**: NativeWind (Tailwind-compatible), shadcn-native or Tamagui (responsive primitives).
- **Auth**: Firebase React Native SDK (email/password → IDToken → Bearer APIs).
- **Data Fetch/State**: TanStack Query (persister for offline), Zustand if complex.
- **Navigation**: Expo Router (file-based, app dir parity).
- **Build/Deploy**: Expo EAS (cloud builds), App Stores.

## Alternatives Considered
| Alternative | Pros | Cons |
|-------------|------|------|
| Flutter | Single codebase, perf | Dart lang, larger APK |
| React Native CLI | Full control | Eject complexity, Android Studio/Xcode req |
| Ionic/Capacitor | Web reuse | WebView perf |
| Swift/Kotlin Native | Ultimate perf | Dual teams |

## Consequences
- **Positive**: Shared React/TS/ Tailwind ecosystem with web. Expo simplifies dev/deploy (no native toolchain). Offline-ready via Query persister.
- **Negative**: Expo limitations (no deep native modules initially). APK/IPA sizes ~20-50MB.
- **Neutral**: Observability via Sentry/Expo tracing (not OTel). GDPR: Local storage encrypted.

## Risks & Mitigations
- **Platform Diffs**: Device testing (Expo Go + EAS Preview).
- **Offline**: Initial online-only; later Realm/Sqlite + sync saga.
- **Tech Debt**: Monitor Expo SDK updates.

## Follow-up
- Expo push notifications (Phase 5?).
- Shared UI components (React Native Web? Later)."
