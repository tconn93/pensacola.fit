# Notepad
<!-- Auto-managed by OMC. Manual edits preserved in MANUAL section. -->

## Priority Context
<!-- ALWAYS loaded. Keep under 500 chars. Critical discoveries only. -->

## Working Memory
<!-- Session notes. Auto-pruned after 7 days. -->
### 2026-05-19 15:00
AI pipeline migration to Vercel AI SDK completed:
- Added ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google to package.json
- Created ai-provider.ts factory with getAIModel() supporting all 3 providers
- Created 4 prompt template files in infrastructure/prompts/ with coach override support
- Added GroceryList, MorningPrepGuide domain types; updated both port interfaces
- Created AIPlanGeneratorAdapter and AINutritionPlanGeneratorAdapter using generateObject + Zod
- Deleted old OpenAIPlanGeneratorAdapter and OpenAINutritionPlanGeneratorAdapter
- Updated server.ts DI wiring — no more OpenAI client, uses AIModelConfig
- Created ADR-011 documenting the decision
- Build has pre-existing type errors (Prisma, otel, saga handlers) unrelated to this migration
- Zero type errors in all new files
### 2026-05-19 15:36
2026-05-19: Built the complete Pensacola.Fit client mobile app (43 new files, 4 updated). Key patterns:
- ThemeProvider wraps entire app, fetches BrandingConfig from /api/branding, falls back to defaults
- 5-tab navigation: Home, Workouts, Nutrition, Progress, Profile
- GroceryList and MorningPrepGuide are the unique selling features with checkable items, animations, category grouping
- All data hooks use TanStack React Query with auth tokens from AuthContext
- SVG-dependent components (MacroCircle, ComplianceDonut, MeasurementGraph) rewritten to pure RN due to missing deps
- Offline support via AsyncStorage queue and cache with useOfflineSync hook
- Reusable UI kit: Button (4 variants), Card, Input, Badge (5 variants), ProgressBar, Timer, CelebrationAnimation
### 2026-05-19 15:36
Coach dashboard built with 18 routes. Key notes: 1) No tsconfig.json existed — created one with @/* path alias; 2) zod not installed — added it; 3) @hookform/resolvers v5 has type incompatibility with zod — fixed with `as any` casts on zodResolver calls in auth/login, auth/signup, onboard pages; 4) Firebase init crashes during SSR/prerender when env vars missing — updated firebase.ts to use placeholder config during SSR; 5) All pages under /dashboard/settings/ provide real UI: branding (color pickers + live preview), gym (team + locations), profile (specialties/certs/AI prefs), billing (plans + history).
### 2026-05-19 15:38
Backend API expansion: Refactored monolithic server.ts into 14 route modules following hexagonal architecture. Created 5 shared middleware files (auth, requireRole, validate, upload, errorHandler). New modules: branding, exercise, habit, messaging, calendar, payment, challenge, integration, notification, ai-builder. Expanded existing: user, workout, nutrition, progress. All modules have Zod validators, Prisma adapters, and proper error handling. server.ts reduced from ~327 to ~130 lines. tsc --noEmit passes with zero errors. Build (tsc + tsc-alias) has pre-existing config issue (noEmit:true + missing outDir). Stripe webhook route placed before global JSON parser for raw body handling.
### 2026-05-19 17:58
Stripe integration: Stripe SDK v22.1.1 uses snake_case for all resource properties (current_period_start, current_period_end, cancel_at_period_end, canceled_at, trial_end, payment_intent). In API version 2025-03-31.basil, current_period_start/end moved from Subscription to SubscriptionItem (subscription.items.data[0]). Invoice payment_intent is a string | Stripe.PaymentIntent union. Webhook handlers need express.raw({ type: 'application/json' }) mounted BEFORE express.json(). The stripeCustomerId field needs to be unique on User model.
### 2026-05-19 17:58
Wired AI Builder routes to real Vercel AI SDK streaming:

1. backend/src/modules/ai-builder/presentation/routes.ts — Replaced hardcoded mock data in generate-workout and generate-meal-plan routes with real streamText() from the Vercel AI SDK. Uses getAIModel() from ai-provider.ts, buildWorkoutPrompts()/buildMealPlanPrompts() from prompt templates. Added per-coach in-memory rate limiter (10 req/60s). Added OTEL spans for AI generation latency. Proper error handling for 504 (timeout), 429 (rate limit), 502 (provider unavailable), 400 (invalid prompt).

2. backend/src/modules/ai-builder/presentation/validators.ts — Added provider/model fields to both schemas. Extended profile to include name/age/weightKg/heightCm.

3. backend/src/modules/nutrition/presentation/routes.ts — Added POST /api/nutrition/prep-guide/generate endpoint that calls generateMorningPrep() on the AINutritionPlanGeneratorAdapter and saves tasks to the database.

4. frontend-web/src/app/dashboard/ai-builder/page.tsx — Replaced mock local functions with real SSE streaming fetch. Added provider/model selector dropdowns. Shows generation stats (duration, tokens) after completion. Abort controller support for cancelling generation.

5. frontend-web/src/lib/hooks/use-ai-builder.ts — Fixed API paths from /api/ai-builder/* to /api/ai/* to match backend routes. Extended mutation types to accept provider/model.

SSE event format: {type:"start",model,provider} → {type:"token",content}* → {type:"done",stats:{totalTokens,durationMs,usage}} | {type:"error",message}

Frontend build passes. Backend tsc --noEmit shows zero errors in modified files (all remaining errors are pre-existing in other modules).
### 2026-05-19 18:14
Completed exercise seed (1000+ exercises from 170 templates with variations across 16 muscle groups), Open Food Facts API integration (food-search.ts), food search + barcode routes, mobile barcode scanner (expo-camera CameraView), photo upload via Firebase Storage (replaced placeholder URL). Backend: 0 TS errors. Mobile: 0 new TS errors (pre-existing auth screen encoding issues only).
### 2026-05-19 18:34
Completed integrations, calendar sync, YouTube import, and habit seed data for Pensacola.Fit.

Changes made:
1. Extended HabitCategory enum with NUTRITION, RECOVERY, GENERAL
2. Rewrote integration sync route with real data storage (Progress + HabitLog, dedup by date)
3. Added GET /api/integrations/:provider/data endpoint for mobile graphs
4. Created iCal feed endpoint (ical.ts) for calendar export from CalendarEvent, WorkoutSession, WorkoutPlan
5. Created YouTube oEmbed import endpoint (youtube.ts) - free API, no key needed
6. Seeded 24 premade habits across 7 categories in seed.ts
7. Updated mobile profile page with real integration status, connect/disconnect, sync buttons
8. Mounted icalRoutes and youtubeImportRoutes in server.ts

Key decisions:
- Integration sync stores all health metrics in Progress.measurements JSON + weight in Progress.weight
- HabitLog entries created only if user has matching STEPS/SLEEP habit assignments
- iCal uses firebaseUid in URL (no auth required - works as calendar subscription URL)
- YouTube oEmbed API is free, no API key needed
- Seed habits deleted first (idempotent) then inserted, matching exercise seed pattern
### 2026-05-19 19:45
FCM push notifications implemented behind PUSH_NOTIFY feature flag:
- fcm.ts: sendPush(), sendMulticast(), cleanupInvalidToken() - env checked at call time
- notification routes: POST /notifications/send queries PushTokens and calls sendMulticast after DB write
- motivational-scheduler: createNotification() queries PushTokens and calls sendPush after DB write
- mobile: notifications.ts with registerForPushNotifications(), usePushNotifications() hook
- mobile _layout.tsx: PushRegistration component uses the hook inside AuthProvider
- app.json: expo-notifications plugin with icon/color config
- package.json: expo-notifications + expo-device deps added
- .env.example: PUSH_NOTIFY=false added
Backend tsc --noEmit: zero errors in modified files. Mobile tsc errors are pre-existing (Expo/Tailwind project never validated with plain tsc).
### 2026-05-19 19:52
Video call integration complete (Jitsi Meet):
- Added VIDEO_CALL to MessageType enum in Prisma schema
- Added videoRoomUrl fields to Message and CalendarEvent models
- Created backend video routes: POST /api/video/rooms, GET /api/video/rooms/:roomId, POST /api/video/rooms/:roomId/join
- Created frontend VideoCallModal component with Jitsi iframe embed
- Updated web messages page with video call button and VIDEO_CALL message rendering
- Updated web calendar page with Join Call button for events with videoRoomUrl
- Created mobile video-calls.ts library (createVideoRoom + joinVideoCall via expo-web-browser)
- Updated mobile profile page with "Start Video Call" menu item
- Room names use UUID prefix: pensacola-fit-{uuid} on meet.jit.si
- Zero TypeScript errors across all three projects for video call files
### 2026-05-19 20:04
MFP nutrition features implementation complete (2026-05-19):
- Schema: Recipe, FastingSession, FoodItem models; micronutrient fields on FoodEntry (11 Float? fields); totalFiber_g/totalSugar_g/totalSodium_mg on DailyNutritionLog; mealTime DateTime on FoodEntry; mealCategory index
- Routes: 15 new endpoints (recipes CRUD+import+log, recent/frequent foods, copy-day, fasting start/stop/current/history, food-database import+stats, mealCategory filter)
- Validators: recipeCreateSchema, recipeImportSchema, copyDaySchema, fastingStartSchema, foodDatabaseImportSchema
- Domain types: Recipe, RecipeIngredient, FastingSession, FoodItem interfaces + micronutrient fields
- Mobile hooks: useRecipes, useRecipe, useCreateRecipe, useDeleteRecipe, useLogRecipe, useImportRecipe, useRecentFoods, useFrequentFoods, useCopyDay, useCurrentFast, useFastingHistory, useStartFast, useStopFast + netCarbs utility
- Mobile screens: Dashboard (meal grouping, net carbs, micro bars, fasting card), Log (Manual/Frequent/Recipes tabs, copy yesterday), Fasting (preset windows, timer, history), Recipes (CRUD, import)
- food-search.ts: extracts micronutrients from Open Food Facts (saturated fat, sodium, cholesterol, vitamins A/C/D, calcium, iron, potassium)
- Both backends and mobile build with zero TypeScript errors
- No added dependencies; recipe URL import uses vanilla regex
### 2026-05-19 21:05
CSV/PDF export implementation:
- Created backend/src/infrastructure/csv-export.ts (RFC 4180 compliant CSV generator)
- Created backend/src/modules/export/presentation/routes.ts (4 export endpoints)
- Mounted in server.ts under /api
- Used pdfmake for PDF generation (no native deps)
- Added userId=me alias for mobile clients who don't know their Prisma ID
- Frontend: Export dropdown in client detail page with date range dialog
- Mobile: Export section in profile with expo-file-system + expo-sharing
- pdfmake has no TS types; used @ts-expect-error for the import
### 2026-05-19 21:11
Assessment form system implementation complete. Key patterns:
- Prisma schema: AssessmentTemplate (Json fields, nullable coachId for defaults) + AssessmentResponse (Json responses map). User has assessmentTemplates[], assessmentResponses[] @relation("ClientResponses"), coachedResponses[] @relation("CoachResponses").
- Backend routes follow habit module patterns: authMiddleware, requireRole, validate middleware chain. PUT on default templates duplicates to new coach-owned template. Client submit uses coachId from template owner or client's assigned coach.
- Frontend hooks use @tanstack/react-query with explicit type generics for mutations (otherwise return type is unknown).
- Toast variant is "destructive" not "error".
- Mobile uses expo-router Link + apiFetch pattern from src/lib/api-client.ts.
- Seed data uses isDefault=true, coachId=null for system templates accessible to all coaches.



## 2026-05-19 15:00
AI pipeline migration to Vercel AI SDK completed:
- Added ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google to package.json
- Created ai-provider.ts factory with getAIModel() supporting all 3 providers
- Created 4 prompt template files in infrastructure/prompts/ with coach override support
- Added GroceryList, MorningPrepGuide domain types; updated both port interfaces
- Created AIPlanGeneratorAdapter and AINutritionPlanGeneratorAdapter using generateObject + Zod
- Deleted old OpenAIPlanGeneratorAdapter and OpenAINutritionPlanGeneratorAdapter
- Updated server.ts DI wiring — no more OpenAI client, uses AIModelConfig
- Created ADR-011 documenting the decision
- Build has pre-existing type errors (Prisma, otel, saga handlers) unrelated to this migration
- Zero type errors in all new files
### 2026-05-19 15:36
2026-05-19: Built the complete Pensacola.Fit client mobile app (43 new files, 4 updated). Key patterns:
- ThemeProvider wraps entire app, fetches BrandingConfig from /api/branding, falls back to defaults
- 5-tab navigation: Home, Workouts, Nutrition, Progress, Profile
- GroceryList and MorningPrepGuide are the unique selling features with checkable items, animations, category grouping
- All data hooks use TanStack React Query with auth tokens from AuthContext
- SVG-dependent components (MacroCircle, ComplianceDonut, MeasurementGraph) rewritten to pure RN due to missing deps
- Offline support via AsyncStorage queue and cache with useOfflineSync hook
- Reusable UI kit: Button (4 variants), Card, Input, Badge (5 variants), ProgressBar, Timer, CelebrationAnimation
### 2026-05-19 15:36
Coach dashboard built with 18 routes. Key notes: 1) No tsconfig.json existed — created one with @/* path alias; 2) zod not installed — added it; 3) @hookform/resolvers v5 has type incompatibility with zod — fixed with `as any` casts on zodResolver calls in auth/login, auth/signup, onboard pages; 4) Firebase init crashes during SSR/prerender when env vars missing — updated firebase.ts to use placeholder config during SSR; 5) All pages under /dashboard/settings/ provide real UI: branding (color pickers + live preview), gym (team + locations), profile (specialties/certs/AI prefs), billing (plans + history).
### 2026-05-19 15:38
Backend API expansion: Refactored monolithic server.ts into 14 route modules following hexagonal architecture. Created 5 shared middleware files (auth, requireRole, validate, upload, errorHandler). New modules: branding, exercise, habit, messaging, calendar, payment, challenge, integration, notification, ai-builder. Expanded existing: user, workout, nutrition, progress. All modules have Zod validators, Prisma adapters, and proper error handling. server.ts reduced from ~327 to ~130 lines. tsc --noEmit passes with zero errors. Build (tsc + tsc-alias) has pre-existing config issue (noEmit:true + missing outDir). Stripe webhook route placed before global JSON parser for raw body handling.
### 2026-05-19 17:58
Stripe integration: Stripe SDK v22.1.1 uses snake_case for all resource properties (current_period_start, current_period_end, cancel_at_period_end, canceled_at, trial_end, payment_intent). In API version 2025-03-31.basil, current_period_start/end moved from Subscription to SubscriptionItem (subscription.items.data[0]). Invoice payment_intent is a string | Stripe.PaymentIntent union. Webhook handlers need express.raw({ type: 'application/json' }) mounted BEFORE express.json(). The stripeCustomerId field needs to be unique on User model.
### 2026-05-19 17:58
Wired AI Builder routes to real Vercel AI SDK streaming:

1. backend/src/modules/ai-builder/presentation/routes.ts — Replaced hardcoded mock data in generate-workout and generate-meal-plan routes with real streamText() from the Vercel AI SDK. Uses getAIModel() from ai-provider.ts, buildWorkoutPrompts()/buildMealPlanPrompts() from prompt templates. Added per-coach in-memory rate limiter (10 req/60s). Added OTEL spans for AI generation latency. Proper error handling for 504 (timeout), 429 (rate limit), 502 (provider unavailable), 400 (invalid prompt).

2. backend/src/modules/ai-builder/presentation/validators.ts — Added provider/model fields to both schemas. Extended profile to include name/age/weightKg/heightCm.

3. backend/src/modules/nutrition/presentation/routes.ts — Added POST /api/nutrition/prep-guide/generate endpoint that calls generateMorningPrep() on the AINutritionPlanGeneratorAdapter and saves tasks to the database.

4. frontend-web/src/app/dashboard/ai-builder/page.tsx — Replaced mock local functions with real SSE streaming fetch. Added provider/model selector dropdowns. Shows generation stats (duration, tokens) after completion. Abort controller support for cancelling generation.

5. frontend-web/src/lib/hooks/use-ai-builder.ts — Fixed API paths from /api/ai-builder/* to /api/ai/* to match backend routes. Extended mutation types to accept provider/model.

SSE event format: {type:"start",model,provider} → {type:"token",content}* → {type:"done",stats:{totalTokens,durationMs,usage}} | {type:"error",message}

Frontend build passes. Backend tsc --noEmit shows zero errors in modified files (all remaining errors are pre-existing in other modules).
### 2026-05-19 18:14
Completed exercise seed (1000+ exercises from 170 templates with variations across 16 muscle groups), Open Food Facts API integration (food-search.ts), food search + barcode routes, mobile barcode scanner (expo-camera CameraView), photo upload via Firebase Storage (replaced placeholder URL). Backend: 0 TS errors. Mobile: 0 new TS errors (pre-existing auth screen encoding issues only).
### 2026-05-19 18:34
Completed integrations, calendar sync, YouTube import, and habit seed data for Pensacola.Fit.

Changes made:
1. Extended HabitCategory enum with NUTRITION, RECOVERY, GENERAL
2. Rewrote integration sync route with real data storage (Progress + HabitLog, dedup by date)
3. Added GET /api/integrations/:provider/data endpoint for mobile graphs
4. Created iCal feed endpoint (ical.ts) for calendar export from CalendarEvent, WorkoutSession, WorkoutPlan
5. Created YouTube oEmbed import endpoint (youtube.ts) - free API, no key needed
6. Seeded 24 premade habits across 7 categories in seed.ts
7. Updated mobile profile page with real integration status, connect/disconnect, sync buttons
8. Mounted icalRoutes and youtubeImportRoutes in server.ts

Key decisions:
- Integration sync stores all health metrics in Progress.measurements JSON + weight in Progress.weight
- HabitLog entries created only if user has matching STEPS/SLEEP habit assignments
- iCal uses firebaseUid in URL (no auth required - works as calendar subscription URL)
- YouTube oEmbed API is free, no API key needed
- Seed habits deleted first (idempotent) then inserted, matching exercise seed pattern
### 2026-05-19 19:45
FCM push notifications implemented behind PUSH_NOTIFY feature flag:
- fcm.ts: sendPush(), sendMulticast(), cleanupInvalidToken() - env checked at call time
- notification routes: POST /notifications/send queries PushTokens and calls sendMulticast after DB write
- motivational-scheduler: createNotification() queries PushTokens and calls sendPush after DB write
- mobile: notifications.ts with registerForPushNotifications(), usePushNotifications() hook
- mobile _layout.tsx: PushRegistration component uses the hook inside AuthProvider
- app.json: expo-notifications plugin with icon/color config
- package.json: expo-notifications + expo-device deps added
- .env.example: PUSH_NOTIFY=false added
Backend tsc --noEmit: zero errors in modified files. Mobile tsc errors are pre-existing (Expo/Tailwind project never validated with plain tsc).
### 2026-05-19 19:52
Video call integration complete (Jitsi Meet):
- Added VIDEO_CALL to MessageType enum in Prisma schema
- Added videoRoomUrl fields to Message and CalendarEvent models
- Created backend video routes: POST /api/video/rooms, GET /api/video/rooms/:roomId, POST /api/video/rooms/:roomId/join
- Created frontend VideoCallModal component with Jitsi iframe embed
- Updated web messages page with video call button and VIDEO_CALL message rendering
- Updated web calendar page with Join Call button for events with videoRoomUrl
- Created mobile video-calls.ts library (createVideoRoom + joinVideoCall via expo-web-browser)
- Updated mobile profile page with "Start Video Call" menu item
- Room names use UUID prefix: pensacola-fit-{uuid} on meet.jit.si
- Zero TypeScript errors across all three projects for video call files
### 2026-05-19 20:04
MFP nutrition features implementation complete (2026-05-19):
- Schema: Recipe, FastingSession, FoodItem models; micronutrient fields on FoodEntry (11 Float? fields); totalFiber_g/totalSugar_g/totalSodium_mg on DailyNutritionLog; mealTime DateTime on FoodEntry; mealCategory index
- Routes: 15 new endpoints (recipes CRUD+import+log, recent/frequent foods, copy-day, fasting start/stop/current/history, food-database import+stats, mealCategory filter)
- Validators: recipeCreateSchema, recipeImportSchema, copyDaySchema, fastingStartSchema, foodDatabaseImportSchema
- Domain types: Recipe, RecipeIngredient, FastingSession, FoodItem interfaces + micronutrient fields
- Mobile hooks: useRecipes, useRecipe, useCreateRecipe, useDeleteRecipe, useLogRecipe, useImportRecipe, useRecentFoods, useFrequentFoods, useCopyDay, useCurrentFast, useFastingHistory, useStartFast, useStopFast + netCarbs utility
- Mobile screens: Dashboard (meal grouping, net carbs, micro bars, fasting card), Log (Manual/Frequent/Recipes tabs, copy yesterday), Fasting (preset windows, timer, history), Recipes (CRUD, import)
- food-search.ts: extracts micronutrients from Open Food Facts (saturated fat, sodium, cholesterol, vitamins A/C/D, calcium, iron, potassium)
- Both backends and mobile build with zero TypeScript errors
- No added dependencies; recipe URL import uses vanilla regex
### 2026-05-19 21:05
CSV/PDF export implementation:
- Created backend/src/infrastructure/csv-export.ts (RFC 4180 compliant CSV generator)
- Created backend/src/modules/export/presentation/routes.ts (4 export endpoints)
- Mounted in server.ts under /api
- Used pdfmake for PDF generation (no native deps)
- Added userId=me alias for mobile clients who don't know their Prisma ID
- Frontend: Export dropdown in client detail page with date range dialog
- Mobile: Export section in profile with expo-file-system + expo-sharing
- pdfmake has no TS types; used @ts-expect-error for the import



## 2026-05-19 15:00
AI pipeline migration to Vercel AI SDK completed:
- Added ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google to package.json
- Created ai-provider.ts factory with getAIModel() supporting all 3 providers
- Created 4 prompt template files in infrastructure/prompts/ with coach override support
- Added GroceryList, MorningPrepGuide domain types; updated both port interfaces
- Created AIPlanGeneratorAdapter and AINutritionPlanGeneratorAdapter using generateObject + Zod
- Deleted old OpenAIPlanGeneratorAdapter and OpenAINutritionPlanGeneratorAdapter
- Updated server.ts DI wiring — no more OpenAI client, uses AIModelConfig
- Created ADR-011 documenting the decision
- Build has pre-existing type errors (Prisma, otel, saga handlers) unrelated to this migration
- Zero type errors in all new files
### 2026-05-19 15:36
2026-05-19: Built the complete Pensacola.Fit client mobile app (43 new files, 4 updated). Key patterns:
- ThemeProvider wraps entire app, fetches BrandingConfig from /api/branding, falls back to defaults
- 5-tab navigation: Home, Workouts, Nutrition, Progress, Profile
- GroceryList and MorningPrepGuide are the unique selling features with checkable items, animations, category grouping
- All data hooks use TanStack React Query with auth tokens from AuthContext
- SVG-dependent components (MacroCircle, ComplianceDonut, MeasurementGraph) rewritten to pure RN due to missing deps
- Offline support via AsyncStorage queue and cache with useOfflineSync hook
- Reusable UI kit: Button (4 variants), Card, Input, Badge (5 variants), ProgressBar, Timer, CelebrationAnimation
### 2026-05-19 15:36
Coach dashboard built with 18 routes. Key notes: 1) No tsconfig.json existed — created one with @/* path alias; 2) zod not installed — added it; 3) @hookform/resolvers v5 has type incompatibility with zod — fixed with `as any` casts on zodResolver calls in auth/login, auth/signup, onboard pages; 4) Firebase init crashes during SSR/prerender when env vars missing — updated firebase.ts to use placeholder config during SSR; 5) All pages under /dashboard/settings/ provide real UI: branding (color pickers + live preview), gym (team + locations), profile (specialties/certs/AI prefs), billing (plans + history).
### 2026-05-19 15:38
Backend API expansion: Refactored monolithic server.ts into 14 route modules following hexagonal architecture. Created 5 shared middleware files (auth, requireRole, validate, upload, errorHandler). New modules: branding, exercise, habit, messaging, calendar, payment, challenge, integration, notification, ai-builder. Expanded existing: user, workout, nutrition, progress. All modules have Zod validators, Prisma adapters, and proper error handling. server.ts reduced from ~327 to ~130 lines. tsc --noEmit passes with zero errors. Build (tsc + tsc-alias) has pre-existing config issue (noEmit:true + missing outDir). Stripe webhook route placed before global JSON parser for raw body handling.
### 2026-05-19 17:58
Stripe integration: Stripe SDK v22.1.1 uses snake_case for all resource properties (current_period_start, current_period_end, cancel_at_period_end, canceled_at, trial_end, payment_intent). In API version 2025-03-31.basil, current_period_start/end moved from Subscription to SubscriptionItem (subscription.items.data[0]). Invoice payment_intent is a string | Stripe.PaymentIntent union. Webhook handlers need express.raw({ type: 'application/json' }) mounted BEFORE express.json(). The stripeCustomerId field needs to be unique on User model.
### 2026-05-19 17:58
Wired AI Builder routes to real Vercel AI SDK streaming:

1. backend/src/modules/ai-builder/presentation/routes.ts — Replaced hardcoded mock data in generate-workout and generate-meal-plan routes with real streamText() from the Vercel AI SDK. Uses getAIModel() from ai-provider.ts, buildWorkoutPrompts()/buildMealPlanPrompts() from prompt templates. Added per-coach in-memory rate limiter (10 req/60s). Added OTEL spans for AI generation latency. Proper error handling for 504 (timeout), 429 (rate limit), 502 (provider unavailable), 400 (invalid prompt).

2. backend/src/modules/ai-builder/presentation/validators.ts — Added provider/model fields to both schemas. Extended profile to include name/age/weightKg/heightCm.

3. backend/src/modules/nutrition/presentation/routes.ts — Added POST /api/nutrition/prep-guide/generate endpoint that calls generateMorningPrep() on the AINutritionPlanGeneratorAdapter and saves tasks to the database.

4. frontend-web/src/app/dashboard/ai-builder/page.tsx — Replaced mock local functions with real SSE streaming fetch. Added provider/model selector dropdowns. Shows generation stats (duration, tokens) after completion. Abort controller support for cancelling generation.

5. frontend-web/src/lib/hooks/use-ai-builder.ts — Fixed API paths from /api/ai-builder/* to /api/ai/* to match backend routes. Extended mutation types to accept provider/model.

SSE event format: {type:"start",model,provider} → {type:"token",content}* → {type:"done",stats:{totalTokens,durationMs,usage}} | {type:"error",message}

Frontend build passes. Backend tsc --noEmit shows zero errors in modified files (all remaining errors are pre-existing in other modules).
### 2026-05-19 18:14
Completed exercise seed (1000+ exercises from 170 templates with variations across 16 muscle groups), Open Food Facts API integration (food-search.ts), food search + barcode routes, mobile barcode scanner (expo-camera CameraView), photo upload via Firebase Storage (replaced placeholder URL). Backend: 0 TS errors. Mobile: 0 new TS errors (pre-existing auth screen encoding issues only).
### 2026-05-19 18:34
Completed integrations, calendar sync, YouTube import, and habit seed data for Pensacola.Fit.

Changes made:
1. Extended HabitCategory enum with NUTRITION, RECOVERY, GENERAL
2. Rewrote integration sync route with real data storage (Progress + HabitLog, dedup by date)
3. Added GET /api/integrations/:provider/data endpoint for mobile graphs
4. Created iCal feed endpoint (ical.ts) for calendar export from CalendarEvent, WorkoutSession, WorkoutPlan
5. Created YouTube oEmbed import endpoint (youtube.ts) - free API, no key needed
6. Seeded 24 premade habits across 7 categories in seed.ts
7. Updated mobile profile page with real integration status, connect/disconnect, sync buttons
8. Mounted icalRoutes and youtubeImportRoutes in server.ts

Key decisions:
- Integration sync stores all health metrics in Progress.measurements JSON + weight in Progress.weight
- HabitLog entries created only if user has matching STEPS/SLEEP habit assignments
- iCal uses firebaseUid in URL (no auth required - works as calendar subscription URL)
- YouTube oEmbed API is free, no API key needed
- Seed habits deleted first (idempotent) then inserted, matching exercise seed pattern
### 2026-05-19 19:45
FCM push notifications implemented behind PUSH_NOTIFY feature flag:
- fcm.ts: sendPush(), sendMulticast(), cleanupInvalidToken() - env checked at call time
- notification routes: POST /notifications/send queries PushTokens and calls sendMulticast after DB write
- motivational-scheduler: createNotification() queries PushTokens and calls sendPush after DB write
- mobile: notifications.ts with registerForPushNotifications(), usePushNotifications() hook
- mobile _layout.tsx: PushRegistration component uses the hook inside AuthProvider
- app.json: expo-notifications plugin with icon/color config
- package.json: expo-notifications + expo-device deps added
- .env.example: PUSH_NOTIFY=false added
Backend tsc --noEmit: zero errors in modified files. Mobile tsc errors are pre-existing (Expo/Tailwind project never validated with plain tsc).
### 2026-05-19 19:52
Video call integration complete (Jitsi Meet):
- Added VIDEO_CALL to MessageType enum in Prisma schema
- Added videoRoomUrl fields to Message and CalendarEvent models
- Created backend video routes: POST /api/video/rooms, GET /api/video/rooms/:roomId, POST /api/video/rooms/:roomId/join
- Created frontend VideoCallModal component with Jitsi iframe embed
- Updated web messages page with video call button and VIDEO_CALL message rendering
- Updated web calendar page with Join Call button for events with videoRoomUrl
- Created mobile video-calls.ts library (createVideoRoom + joinVideoCall via expo-web-browser)
- Updated mobile profile page with "Start Video Call" menu item
- Room names use UUID prefix: pensacola-fit-{uuid} on meet.jit.si
- Zero TypeScript errors across all three projects for video call files
### 2026-05-19 20:04
MFP nutrition features implementation complete (2026-05-19):
- Schema: Recipe, FastingSession, FoodItem models; micronutrient fields on FoodEntry (11 Float? fields); totalFiber_g/totalSugar_g/totalSodium_mg on DailyNutritionLog; mealTime DateTime on FoodEntry; mealCategory index
- Routes: 15 new endpoints (recipes CRUD+import+log, recent/frequent foods, copy-day, fasting start/stop/current/history, food-database import+stats, mealCategory filter)
- Validators: recipeCreateSchema, recipeImportSchema, copyDaySchema, fastingStartSchema, foodDatabaseImportSchema
- Domain types: Recipe, RecipeIngredient, FastingSession, FoodItem interfaces + micronutrient fields
- Mobile hooks: useRecipes, useRecipe, useCreateRecipe, useDeleteRecipe, useLogRecipe, useImportRecipe, useRecentFoods, useFrequentFoods, useCopyDay, useCurrentFast, useFastingHistory, useStartFast, useStopFast + netCarbs utility
- Mobile screens: Dashboard (meal grouping, net carbs, micro bars, fasting card), Log (Manual/Frequent/Recipes tabs, copy yesterday), Fasting (preset windows, timer, history), Recipes (CRUD, import)
- food-search.ts: extracts micronutrients from Open Food Facts (saturated fat, sodium, cholesterol, vitamins A/C/D, calcium, iron, potassium)
- Both backends and mobile build with zero TypeScript errors
- No added dependencies; recipe URL import uses vanilla regex



## 2026-05-19 15:00
AI pipeline migration to Vercel AI SDK completed:
- Added ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google to package.json
- Created ai-provider.ts factory with getAIModel() supporting all 3 providers
- Created 4 prompt template files in infrastructure/prompts/ with coach override support
- Added GroceryList, MorningPrepGuide domain types; updated both port interfaces
- Created AIPlanGeneratorAdapter and AINutritionPlanGeneratorAdapter using generateObject + Zod
- Deleted old OpenAIPlanGeneratorAdapter and OpenAINutritionPlanGeneratorAdapter
- Updated server.ts DI wiring — no more OpenAI client, uses AIModelConfig
- Created ADR-011 documenting the decision
- Build has pre-existing type errors (Prisma, otel, saga handlers) unrelated to this migration
- Zero type errors in all new files
### 2026-05-19 15:36
2026-05-19: Built the complete Pensacola.Fit client mobile app (43 new files, 4 updated). Key patterns:
- ThemeProvider wraps entire app, fetches BrandingConfig from /api/branding, falls back to defaults
- 5-tab navigation: Home, Workouts, Nutrition, Progress, Profile
- GroceryList and MorningPrepGuide are the unique selling features with checkable items, animations, category grouping
- All data hooks use TanStack React Query with auth tokens from AuthContext
- SVG-dependent components (MacroCircle, ComplianceDonut, MeasurementGraph) rewritten to pure RN due to missing deps
- Offline support via AsyncStorage queue and cache with useOfflineSync hook
- Reusable UI kit: Button (4 variants), Card, Input, Badge (5 variants), ProgressBar, Timer, CelebrationAnimation
### 2026-05-19 15:36
Coach dashboard built with 18 routes. Key notes: 1) No tsconfig.json existed — created one with @/* path alias; 2) zod not installed — added it; 3) @hookform/resolvers v5 has type incompatibility with zod — fixed with `as any` casts on zodResolver calls in auth/login, auth/signup, onboard pages; 4) Firebase init crashes during SSR/prerender when env vars missing — updated firebase.ts to use placeholder config during SSR; 5) All pages under /dashboard/settings/ provide real UI: branding (color pickers + live preview), gym (team + locations), profile (specialties/certs/AI prefs), billing (plans + history).
### 2026-05-19 15:38
Backend API expansion: Refactored monolithic server.ts into 14 route modules following hexagonal architecture. Created 5 shared middleware files (auth, requireRole, validate, upload, errorHandler). New modules: branding, exercise, habit, messaging, calendar, payment, challenge, integration, notification, ai-builder. Expanded existing: user, workout, nutrition, progress. All modules have Zod validators, Prisma adapters, and proper error handling. server.ts reduced from ~327 to ~130 lines. tsc --noEmit passes with zero errors. Build (tsc + tsc-alias) has pre-existing config issue (noEmit:true + missing outDir). Stripe webhook route placed before global JSON parser for raw body handling.
### 2026-05-19 17:58
Stripe integration: Stripe SDK v22.1.1 uses snake_case for all resource properties (current_period_start, current_period_end, cancel_at_period_end, canceled_at, trial_end, payment_intent). In API version 2025-03-31.basil, current_period_start/end moved from Subscription to SubscriptionItem (subscription.items.data[0]). Invoice payment_intent is a string | Stripe.PaymentIntent union. Webhook handlers need express.raw({ type: 'application/json' }) mounted BEFORE express.json(). The stripeCustomerId field needs to be unique on User model.
### 2026-05-19 17:58
Wired AI Builder routes to real Vercel AI SDK streaming:

1. backend/src/modules/ai-builder/presentation/routes.ts — Replaced hardcoded mock data in generate-workout and generate-meal-plan routes with real streamText() from the Vercel AI SDK. Uses getAIModel() from ai-provider.ts, buildWorkoutPrompts()/buildMealPlanPrompts() from prompt templates. Added per-coach in-memory rate limiter (10 req/60s). Added OTEL spans for AI generation latency. Proper error handling for 504 (timeout), 429 (rate limit), 502 (provider unavailable), 400 (invalid prompt).

2. backend/src/modules/ai-builder/presentation/validators.ts — Added provider/model fields to both schemas. Extended profile to include name/age/weightKg/heightCm.

3. backend/src/modules/nutrition/presentation/routes.ts — Added POST /api/nutrition/prep-guide/generate endpoint that calls generateMorningPrep() on the AINutritionPlanGeneratorAdapter and saves tasks to the database.

4. frontend-web/src/app/dashboard/ai-builder/page.tsx — Replaced mock local functions with real SSE streaming fetch. Added provider/model selector dropdowns. Shows generation stats (duration, tokens) after completion. Abort controller support for cancelling generation.

5. frontend-web/src/lib/hooks/use-ai-builder.ts — Fixed API paths from /api/ai-builder/* to /api/ai/* to match backend routes. Extended mutation types to accept provider/model.

SSE event format: {type:"start",model,provider} → {type:"token",content}* → {type:"done",stats:{totalTokens,durationMs,usage}} | {type:"error",message}

Frontend build passes. Backend tsc --noEmit shows zero errors in modified files (all remaining errors are pre-existing in other modules).
### 2026-05-19 18:14
Completed exercise seed (1000+ exercises from 170 templates with variations across 16 muscle groups), Open Food Facts API integration (food-search.ts), food search + barcode routes, mobile barcode scanner (expo-camera CameraView), photo upload via Firebase Storage (replaced placeholder URL). Backend: 0 TS errors. Mobile: 0 new TS errors (pre-existing auth screen encoding issues only).
### 2026-05-19 18:34
Completed integrations, calendar sync, YouTube import, and habit seed data for Pensacola.Fit.

Changes made:
1. Extended HabitCategory enum with NUTRITION, RECOVERY, GENERAL
2. Rewrote integration sync route with real data storage (Progress + HabitLog, dedup by date)
3. Added GET /api/integrations/:provider/data endpoint for mobile graphs
4. Created iCal feed endpoint (ical.ts) for calendar export from CalendarEvent, WorkoutSession, WorkoutPlan
5. Created YouTube oEmbed import endpoint (youtube.ts) - free API, no key needed
6. Seeded 24 premade habits across 7 categories in seed.ts
7. Updated mobile profile page with real integration status, connect/disconnect, sync buttons
8. Mounted icalRoutes and youtubeImportRoutes in server.ts

Key decisions:
- Integration sync stores all health metrics in Progress.measurements JSON + weight in Progress.weight
- HabitLog entries created only if user has matching STEPS/SLEEP habit assignments
- iCal uses firebaseUid in URL (no auth required - works as calendar subscription URL)
- YouTube oEmbed API is free, no API key needed
- Seed habits deleted first (idempotent) then inserted, matching exercise seed pattern
### 2026-05-19 19:45
FCM push notifications implemented behind PUSH_NOTIFY feature flag:
- fcm.ts: sendPush(), sendMulticast(), cleanupInvalidToken() - env checked at call time
- notification routes: POST /notifications/send queries PushTokens and calls sendMulticast after DB write
- motivational-scheduler: createNotification() queries PushTokens and calls sendPush after DB write
- mobile: notifications.ts with registerForPushNotifications(), usePushNotifications() hook
- mobile _layout.tsx: PushRegistration component uses the hook inside AuthProvider
- app.json: expo-notifications plugin with icon/color config
- package.json: expo-notifications + expo-device deps added
- .env.example: PUSH_NOTIFY=false added
Backend tsc --noEmit: zero errors in modified files. Mobile tsc errors are pre-existing (Expo/Tailwind project never validated with plain tsc).
### 2026-05-19 19:52
Video call integration complete (Jitsi Meet):
- Added VIDEO_CALL to MessageType enum in Prisma schema
- Added videoRoomUrl fields to Message and CalendarEvent models
- Created backend video routes: POST /api/video/rooms, GET /api/video/rooms/:roomId, POST /api/video/rooms/:roomId/join
- Created frontend VideoCallModal component with Jitsi iframe embed
- Updated web messages page with video call button and VIDEO_CALL message rendering
- Updated web calendar page with Join Call button for events with videoRoomUrl
- Created mobile video-calls.ts library (createVideoRoom + joinVideoCall via expo-web-browser)
- Updated mobile profile page with "Start Video Call" menu item
- Room names use UUID prefix: pensacola-fit-{uuid} on meet.jit.si
- Zero TypeScript errors across all three projects for video call files


## 2026-05-19 15:00
AI pipeline migration to Vercel AI SDK completed:
- Added ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google to package.json
- Created ai-provider.ts factory with getAIModel() supporting all 3 providers
- Created 4 prompt template files in infrastructure/prompts/ with coach override support
- Added GroceryList, MorningPrepGuide domain types; updated both port interfaces
- Created AIPlanGeneratorAdapter and AINutritionPlanGeneratorAdapter using generateObject + Zod
- Deleted old OpenAIPlanGeneratorAdapter and OpenAINutritionPlanGeneratorAdapter
- Updated server.ts DI wiring — no more OpenAI client, uses AIModelConfig
- Created ADR-011 documenting the decision
- Build has pre-existing type errors (Prisma, otel, saga handlers) unrelated to this migration
- Zero type errors in all new files
### 2026-05-19 15:36
2026-05-19: Built the complete Pensacola.Fit client mobile app (43 new files, 4 updated). Key patterns:
- ThemeProvider wraps entire app, fetches BrandingConfig from /api/branding, falls back to defaults
- 5-tab navigation: Home, Workouts, Nutrition, Progress, Profile
- GroceryList and MorningPrepGuide are the unique selling features with checkable items, animations, category grouping
- All data hooks use TanStack React Query with auth tokens from AuthContext
- SVG-dependent components (MacroCircle, ComplianceDonut, MeasurementGraph) rewritten to pure RN due to missing deps
- Offline support via AsyncStorage queue and cache with useOfflineSync hook
- Reusable UI kit: Button (4 variants), Card, Input, Badge (5 variants), ProgressBar, Timer, CelebrationAnimation
### 2026-05-19 15:36
Coach dashboard built with 18 routes. Key notes: 1) No tsconfig.json existed — created one with @/* path alias; 2) zod not installed — added it; 3) @hookform/resolvers v5 has type incompatibility with zod — fixed with `as any` casts on zodResolver calls in auth/login, auth/signup, onboard pages; 4) Firebase init crashes during SSR/prerender when env vars missing — updated firebase.ts to use placeholder config during SSR; 5) All pages under /dashboard/settings/ provide real UI: branding (color pickers + live preview), gym (team + locations), profile (specialties/certs/AI prefs), billing (plans + history).
### 2026-05-19 15:38
Backend API expansion: Refactored monolithic server.ts into 14 route modules following hexagonal architecture. Created 5 shared middleware files (auth, requireRole, validate, upload, errorHandler). New modules: branding, exercise, habit, messaging, calendar, payment, challenge, integration, notification, ai-builder. Expanded existing: user, workout, nutrition, progress. All modules have Zod validators, Prisma adapters, and proper error handling. server.ts reduced from ~327 to ~130 lines. tsc --noEmit passes with zero errors. Build (tsc + tsc-alias) has pre-existing config issue (noEmit:true + missing outDir). Stripe webhook route placed before global JSON parser for raw body handling.
### 2026-05-19 17:58
Stripe integration: Stripe SDK v22.1.1 uses snake_case for all resource properties (current_period_start, current_period_end, cancel_at_period_end, canceled_at, trial_end, payment_intent). In API version 2025-03-31.basil, current_period_start/end moved from Subscription to SubscriptionItem (subscription.items.data[0]). Invoice payment_intent is a string | Stripe.PaymentIntent union. Webhook handlers need express.raw({ type: 'application/json' }) mounted BEFORE express.json(). The stripeCustomerId field needs to be unique on User model.
### 2026-05-19 17:58
Wired AI Builder routes to real Vercel AI SDK streaming:

1. backend/src/modules/ai-builder/presentation/routes.ts — Replaced hardcoded mock data in generate-workout and generate-meal-plan routes with real streamText() from the Vercel AI SDK. Uses getAIModel() from ai-provider.ts, buildWorkoutPrompts()/buildMealPlanPrompts() from prompt templates. Added per-coach in-memory rate limiter (10 req/60s). Added OTEL spans for AI generation latency. Proper error handling for 504 (timeout), 429 (rate limit), 502 (provider unavailable), 400 (invalid prompt).

2. backend/src/modules/ai-builder/presentation/validators.ts — Added provider/model fields to both schemas. Extended profile to include name/age/weightKg/heightCm.

3. backend/src/modules/nutrition/presentation/routes.ts — Added POST /api/nutrition/prep-guide/generate endpoint that calls generateMorningPrep() on the AINutritionPlanGeneratorAdapter and saves tasks to the database.

4. frontend-web/src/app/dashboard/ai-builder/page.tsx — Replaced mock local functions with real SSE streaming fetch. Added provider/model selector dropdowns. Shows generation stats (duration, tokens) after completion. Abort controller support for cancelling generation.

5. frontend-web/src/lib/hooks/use-ai-builder.ts — Fixed API paths from /api/ai-builder/* to /api/ai/* to match backend routes. Extended mutation types to accept provider/model.

SSE event format: {type:"start",model,provider} → {type:"token",content}* → {type:"done",stats:{totalTokens,durationMs,usage}} | {type:"error",message}

Frontend build passes. Backend tsc --noEmit shows zero errors in modified files (all remaining errors are pre-existing in other modules).
### 2026-05-19 18:14
Completed exercise seed (1000+ exercises from 170 templates with variations across 16 muscle groups), Open Food Facts API integration (food-search.ts), food search + barcode routes, mobile barcode scanner (expo-camera CameraView), photo upload via Firebase Storage (replaced placeholder URL). Backend: 0 TS errors. Mobile: 0 new TS errors (pre-existing auth screen encoding issues only).
### 2026-05-19 18:34
Completed integrations, calendar sync, YouTube import, and habit seed data for Pensacola.Fit.

Changes made:
1. Extended HabitCategory enum with NUTRITION, RECOVERY, GENERAL
2. Rewrote integration sync route with real data storage (Progress + HabitLog, dedup by date)
3. Added GET /api/integrations/:provider/data endpoint for mobile graphs
4. Created iCal feed endpoint (ical.ts) for calendar export from CalendarEvent, WorkoutSession, WorkoutPlan
5. Created YouTube oEmbed import endpoint (youtube.ts) - free API, no key needed
6. Seeded 24 premade habits across 7 categories in seed.ts
7. Updated mobile profile page with real integration status, connect/disconnect, sync buttons
8. Mounted icalRoutes and youtubeImportRoutes in server.ts

Key decisions:
- Integration sync stores all health metrics in Progress.measurements JSON + weight in Progress.weight
- HabitLog entries created only if user has matching STEPS/SLEEP habit assignments
- iCal uses firebaseUid in URL (no auth required - works as calendar subscription URL)
- YouTube oEmbed API is free, no API key needed
- Seed habits deleted first (idempotent) then inserted, matching exercise seed pattern
### 2026-05-19 19:45
FCM push notifications implemented behind PUSH_NOTIFY feature flag:
- fcm.ts: sendPush(), sendMulticast(), cleanupInvalidToken() - env checked at call time
- notification routes: POST /notifications/send queries PushTokens and calls sendMulticast after DB write
- motivational-scheduler: createNotification() queries PushTokens and calls sendPush after DB write
- mobile: notifications.ts with registerForPushNotifications(), usePushNotifications() hook
- mobile _layout.tsx: PushRegistration component uses the hook inside AuthProvider
- app.json: expo-notifications plugin with icon/color config
- package.json: expo-notifications + expo-device deps added
- .env.example: PUSH_NOTIFY=false added
Backend tsc --noEmit: zero errors in modified files. Mobile tsc errors are pre-existing (Expo/Tailwind project never validated with plain tsc).


## 2026-05-19 15:00
AI pipeline migration to Vercel AI SDK completed:
- Added ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google to package.json
- Created ai-provider.ts factory with getAIModel() supporting all 3 providers
- Created 4 prompt template files in infrastructure/prompts/ with coach override support
- Added GroceryList, MorningPrepGuide domain types; updated both port interfaces
- Created AIPlanGeneratorAdapter and AINutritionPlanGeneratorAdapter using generateObject + Zod
- Deleted old OpenAIPlanGeneratorAdapter and OpenAINutritionPlanGeneratorAdapter
- Updated server.ts DI wiring — no more OpenAI client, uses AIModelConfig
- Created ADR-011 documenting the decision
- Build has pre-existing type errors (Prisma, otel, saga handlers) unrelated to this migration
- Zero type errors in all new files
### 2026-05-19 15:36
2026-05-19: Built the complete Pensacola.Fit client mobile app (43 new files, 4 updated). Key patterns:
- ThemeProvider wraps entire app, fetches BrandingConfig from /api/branding, falls back to defaults
- 5-tab navigation: Home, Workouts, Nutrition, Progress, Profile
- GroceryList and MorningPrepGuide are the unique selling features with checkable items, animations, category grouping
- All data hooks use TanStack React Query with auth tokens from AuthContext
- SVG-dependent components (MacroCircle, ComplianceDonut, MeasurementGraph) rewritten to pure RN due to missing deps
- Offline support via AsyncStorage queue and cache with useOfflineSync hook
- Reusable UI kit: Button (4 variants), Card, Input, Badge (5 variants), ProgressBar, Timer, CelebrationAnimation
### 2026-05-19 15:36
Coach dashboard built with 18 routes. Key notes: 1) No tsconfig.json existed — created one with @/* path alias; 2) zod not installed — added it; 3) @hookform/resolvers v5 has type incompatibility with zod — fixed with `as any` casts on zodResolver calls in auth/login, auth/signup, onboard pages; 4) Firebase init crashes during SSR/prerender when env vars missing — updated firebase.ts to use placeholder config during SSR; 5) All pages under /dashboard/settings/ provide real UI: branding (color pickers + live preview), gym (team + locations), profile (specialties/certs/AI prefs), billing (plans + history).
### 2026-05-19 15:38
Backend API expansion: Refactored monolithic server.ts into 14 route modules following hexagonal architecture. Created 5 shared middleware files (auth, requireRole, validate, upload, errorHandler). New modules: branding, exercise, habit, messaging, calendar, payment, challenge, integration, notification, ai-builder. Expanded existing: user, workout, nutrition, progress. All modules have Zod validators, Prisma adapters, and proper error handling. server.ts reduced from ~327 to ~130 lines. tsc --noEmit passes with zero errors. Build (tsc + tsc-alias) has pre-existing config issue (noEmit:true + missing outDir). Stripe webhook route placed before global JSON parser for raw body handling.
### 2026-05-19 17:58
Stripe integration: Stripe SDK v22.1.1 uses snake_case for all resource properties (current_period_start, current_period_end, cancel_at_period_end, canceled_at, trial_end, payment_intent). In API version 2025-03-31.basil, current_period_start/end moved from Subscription to SubscriptionItem (subscription.items.data[0]). Invoice payment_intent is a string | Stripe.PaymentIntent union. Webhook handlers need express.raw({ type: 'application/json' }) mounted BEFORE express.json(). The stripeCustomerId field needs to be unique on User model.
### 2026-05-19 17:58
Wired AI Builder routes to real Vercel AI SDK streaming:

1. backend/src/modules/ai-builder/presentation/routes.ts — Replaced hardcoded mock data in generate-workout and generate-meal-plan routes with real streamText() from the Vercel AI SDK. Uses getAIModel() from ai-provider.ts, buildWorkoutPrompts()/buildMealPlanPrompts() from prompt templates. Added per-coach in-memory rate limiter (10 req/60s). Added OTEL spans for AI generation latency. Proper error handling for 504 (timeout), 429 (rate limit), 502 (provider unavailable), 400 (invalid prompt).

2. backend/src/modules/ai-builder/presentation/validators.ts — Added provider/model fields to both schemas. Extended profile to include name/age/weightKg/heightCm.

3. backend/src/modules/nutrition/presentation/routes.ts — Added POST /api/nutrition/prep-guide/generate endpoint that calls generateMorningPrep() on the AINutritionPlanGeneratorAdapter and saves tasks to the database.

4. frontend-web/src/app/dashboard/ai-builder/page.tsx — Replaced mock local functions with real SSE streaming fetch. Added provider/model selector dropdowns. Shows generation stats (duration, tokens) after completion. Abort controller support for cancelling generation.

5. frontend-web/src/lib/hooks/use-ai-builder.ts — Fixed API paths from /api/ai-builder/* to /api/ai/* to match backend routes. Extended mutation types to accept provider/model.

SSE event format: {type:"start",model,provider} → {type:"token",content}* → {type:"done",stats:{totalTokens,durationMs,usage}} | {type:"error",message}

Frontend build passes. Backend tsc --noEmit shows zero errors in modified files (all remaining errors are pre-existing in other modules).
### 2026-05-19 18:14
Completed exercise seed (1000+ exercises from 170 templates with variations across 16 muscle groups), Open Food Facts API integration (food-search.ts), food search + barcode routes, mobile barcode scanner (expo-camera CameraView), photo upload via Firebase Storage (replaced placeholder URL). Backend: 0 TS errors. Mobile: 0 new TS errors (pre-existing auth screen encoding issues only).
### 2026-05-19 18:34
Completed integrations, calendar sync, YouTube import, and habit seed data for Pensacola.Fit.

Changes made:
1. Extended HabitCategory enum with NUTRITION, RECOVERY, GENERAL
2. Rewrote integration sync route with real data storage (Progress + HabitLog, dedup by date)
3. Added GET /api/integrations/:provider/data endpoint for mobile graphs
4. Created iCal feed endpoint (ical.ts) for calendar export from CalendarEvent, WorkoutSession, WorkoutPlan
5. Created YouTube oEmbed import endpoint (youtube.ts) - free API, no key needed
6. Seeded 24 premade habits across 7 categories in seed.ts
7. Updated mobile profile page with real integration status, connect/disconnect, sync buttons
8. Mounted icalRoutes and youtubeImportRoutes in server.ts

Key decisions:
- Integration sync stores all health metrics in Progress.measurements JSON + weight in Progress.weight
- HabitLog entries created only if user has matching STEPS/SLEEP habit assignments
- iCal uses firebaseUid in URL (no auth required - works as calendar subscription URL)
- YouTube oEmbed API is free, no API key needed
- Seed habits deleted first (idempotent) then inserted, matching exercise seed pattern


## 2026-05-19 15:00
AI pipeline migration to Vercel AI SDK completed:
- Added ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google to package.json
- Created ai-provider.ts factory with getAIModel() supporting all 3 providers
- Created 4 prompt template files in infrastructure/prompts/ with coach override support
- Added GroceryList, MorningPrepGuide domain types; updated both port interfaces
- Created AIPlanGeneratorAdapter and AINutritionPlanGeneratorAdapter using generateObject + Zod
- Deleted old OpenAIPlanGeneratorAdapter and OpenAINutritionPlanGeneratorAdapter
- Updated server.ts DI wiring — no more OpenAI client, uses AIModelConfig
- Created ADR-011 documenting the decision
- Build has pre-existing type errors (Prisma, otel, saga handlers) unrelated to this migration
- Zero type errors in all new files
### 2026-05-19 15:36
2026-05-19: Built the complete Pensacola.Fit client mobile app (43 new files, 4 updated). Key patterns:
- ThemeProvider wraps entire app, fetches BrandingConfig from /api/branding, falls back to defaults
- 5-tab navigation: Home, Workouts, Nutrition, Progress, Profile
- GroceryList and MorningPrepGuide are the unique selling features with checkable items, animations, category grouping
- All data hooks use TanStack React Query with auth tokens from AuthContext
- SVG-dependent components (MacroCircle, ComplianceDonut, MeasurementGraph) rewritten to pure RN due to missing deps
- Offline support via AsyncStorage queue and cache with useOfflineSync hook
- Reusable UI kit: Button (4 variants), Card, Input, Badge (5 variants), ProgressBar, Timer, CelebrationAnimation
### 2026-05-19 15:36
Coach dashboard built with 18 routes. Key notes: 1) No tsconfig.json existed — created one with @/* path alias; 2) zod not installed — added it; 3) @hookform/resolvers v5 has type incompatibility with zod — fixed with `as any` casts on zodResolver calls in auth/login, auth/signup, onboard pages; 4) Firebase init crashes during SSR/prerender when env vars missing — updated firebase.ts to use placeholder config during SSR; 5) All pages under /dashboard/settings/ provide real UI: branding (color pickers + live preview), gym (team + locations), profile (specialties/certs/AI prefs), billing (plans + history).
### 2026-05-19 15:38
Backend API expansion: Refactored monolithic server.ts into 14 route modules following hexagonal architecture. Created 5 shared middleware files (auth, requireRole, validate, upload, errorHandler). New modules: branding, exercise, habit, messaging, calendar, payment, challenge, integration, notification, ai-builder. Expanded existing: user, workout, nutrition, progress. All modules have Zod validators, Prisma adapters, and proper error handling. server.ts reduced from ~327 to ~130 lines. tsc --noEmit passes with zero errors. Build (tsc + tsc-alias) has pre-existing config issue (noEmit:true + missing outDir). Stripe webhook route placed before global JSON parser for raw body handling.
### 2026-05-19 17:58
Stripe integration: Stripe SDK v22.1.1 uses snake_case for all resource properties (current_period_start, current_period_end, cancel_at_period_end, canceled_at, trial_end, payment_intent). In API version 2025-03-31.basil, current_period_start/end moved from Subscription to SubscriptionItem (subscription.items.data[0]). Invoice payment_intent is a string | Stripe.PaymentIntent union. Webhook handlers need express.raw({ type: 'application/json' }) mounted BEFORE express.json(). The stripeCustomerId field needs to be unique on User model.
### 2026-05-19 17:58
Wired AI Builder routes to real Vercel AI SDK streaming:

1. backend/src/modules/ai-builder/presentation/routes.ts — Replaced hardcoded mock data in generate-workout and generate-meal-plan routes with real streamText() from the Vercel AI SDK. Uses getAIModel() from ai-provider.ts, buildWorkoutPrompts()/buildMealPlanPrompts() from prompt templates. Added per-coach in-memory rate limiter (10 req/60s). Added OTEL spans for AI generation latency. Proper error handling for 504 (timeout), 429 (rate limit), 502 (provider unavailable), 400 (invalid prompt).

2. backend/src/modules/ai-builder/presentation/validators.ts — Added provider/model fields to both schemas. Extended profile to include name/age/weightKg/heightCm.

3. backend/src/modules/nutrition/presentation/routes.ts — Added POST /api/nutrition/prep-guide/generate endpoint that calls generateMorningPrep() on the AINutritionPlanGeneratorAdapter and saves tasks to the database.

4. frontend-web/src/app/dashboard/ai-builder/page.tsx — Replaced mock local functions with real SSE streaming fetch. Added provider/model selector dropdowns. Shows generation stats (duration, tokens) after completion. Abort controller support for cancelling generation.

5. frontend-web/src/lib/hooks/use-ai-builder.ts — Fixed API paths from /api/ai-builder/* to /api/ai/* to match backend routes. Extended mutation types to accept provider/model.

SSE event format: {type:"start",model,provider} → {type:"token",content}* → {type:"done",stats:{totalTokens,durationMs,usage}} | {type:"error",message}

Frontend build passes. Backend tsc --noEmit shows zero errors in modified files (all remaining errors are pre-existing in other modules).
### 2026-05-19 18:14
Completed exercise seed (1000+ exercises from 170 templates with variations across 16 muscle groups), Open Food Facts API integration (food-search.ts), food search + barcode routes, mobile barcode scanner (expo-camera CameraView), photo upload via Firebase Storage (replaced placeholder URL). Backend: 0 TS errors. Mobile: 0 new TS errors (pre-existing auth screen encoding issues only).


## 2026-05-19 15:00
AI pipeline migration to Vercel AI SDK completed:
- Added ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google to package.json
- Created ai-provider.ts factory with getAIModel() supporting all 3 providers
- Created 4 prompt template files in infrastructure/prompts/ with coach override support
- Added GroceryList, MorningPrepGuide domain types; updated both port interfaces
- Created AIPlanGeneratorAdapter and AINutritionPlanGeneratorAdapter using generateObject + Zod
- Deleted old OpenAIPlanGeneratorAdapter and OpenAINutritionPlanGeneratorAdapter
- Updated server.ts DI wiring — no more OpenAI client, uses AIModelConfig
- Created ADR-011 documenting the decision
- Build has pre-existing type errors (Prisma, otel, saga handlers) unrelated to this migration
- Zero type errors in all new files
### 2026-05-19 15:36
2026-05-19: Built the complete Pensacola.Fit client mobile app (43 new files, 4 updated). Key patterns:
- ThemeProvider wraps entire app, fetches BrandingConfig from /api/branding, falls back to defaults
- 5-tab navigation: Home, Workouts, Nutrition, Progress, Profile
- GroceryList and MorningPrepGuide are the unique selling features with checkable items, animations, category grouping
- All data hooks use TanStack React Query with auth tokens from AuthContext
- SVG-dependent components (MacroCircle, ComplianceDonut, MeasurementGraph) rewritten to pure RN due to missing deps
- Offline support via AsyncStorage queue and cache with useOfflineSync hook
- Reusable UI kit: Button (4 variants), Card, Input, Badge (5 variants), ProgressBar, Timer, CelebrationAnimation
### 2026-05-19 15:36
Coach dashboard built with 18 routes. Key notes: 1) No tsconfig.json existed — created one with @/* path alias; 2) zod not installed — added it; 3) @hookform/resolvers v5 has type incompatibility with zod — fixed with `as any` casts on zodResolver calls in auth/login, auth/signup, onboard pages; 4) Firebase init crashes during SSR/prerender when env vars missing — updated firebase.ts to use placeholder config during SSR; 5) All pages under /dashboard/settings/ provide real UI: branding (color pickers + live preview), gym (team + locations), profile (specialties/certs/AI prefs), billing (plans + history).
### 2026-05-19 15:38
Backend API expansion: Refactored monolithic server.ts into 14 route modules following hexagonal architecture. Created 5 shared middleware files (auth, requireRole, validate, upload, errorHandler). New modules: branding, exercise, habit, messaging, calendar, payment, challenge, integration, notification, ai-builder. Expanded existing: user, workout, nutrition, progress. All modules have Zod validators, Prisma adapters, and proper error handling. server.ts reduced from ~327 to ~130 lines. tsc --noEmit passes with zero errors. Build (tsc + tsc-alias) has pre-existing config issue (noEmit:true + missing outDir). Stripe webhook route placed before global JSON parser for raw body handling.
### 2026-05-19 17:58
Stripe integration: Stripe SDK v22.1.1 uses snake_case for all resource properties (current_period_start, current_period_end, cancel_at_period_end, canceled_at, trial_end, payment_intent). In API version 2025-03-31.basil, current_period_start/end moved from Subscription to SubscriptionItem (subscription.items.data[0]). Invoice payment_intent is a string | Stripe.PaymentIntent union. Webhook handlers need express.raw({ type: 'application/json' }) mounted BEFORE express.json(). The stripeCustomerId field needs to be unique on User model.
### 2026-05-19 17:58
Wired AI Builder routes to real Vercel AI SDK streaming:

1. backend/src/modules/ai-builder/presentation/routes.ts — Replaced hardcoded mock data in generate-workout and generate-meal-plan routes with real streamText() from the Vercel AI SDK. Uses getAIModel() from ai-provider.ts, buildWorkoutPrompts()/buildMealPlanPrompts() from prompt templates. Added per-coach in-memory rate limiter (10 req/60s). Added OTEL spans for AI generation latency. Proper error handling for 504 (timeout), 429 (rate limit), 502 (provider unavailable), 400 (invalid prompt).

2. backend/src/modules/ai-builder/presentation/validators.ts — Added provider/model fields to both schemas. Extended profile to include name/age/weightKg/heightCm.

3. backend/src/modules/nutrition/presentation/routes.ts — Added POST /api/nutrition/prep-guide/generate endpoint that calls generateMorningPrep() on the AINutritionPlanGeneratorAdapter and saves tasks to the database.

4. frontend-web/src/app/dashboard/ai-builder/page.tsx — Replaced mock local functions with real SSE streaming fetch. Added provider/model selector dropdowns. Shows generation stats (duration, tokens) after completion. Abort controller support for cancelling generation.

5. frontend-web/src/lib/hooks/use-ai-builder.ts — Fixed API paths from /api/ai-builder/* to /api/ai/* to match backend routes. Extended mutation types to accept provider/model.

SSE event format: {type:"start",model,provider} → {type:"token",content}* → {type:"done",stats:{totalTokens,durationMs,usage}} | {type:"error",message}

Frontend build passes. Backend tsc --noEmit shows zero errors in modified files (all remaining errors are pre-existing in other modules).



## 2026-05-19 15:00
AI pipeline migration to Vercel AI SDK completed:
- Added ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google to package.json
- Created ai-provider.ts factory with getAIModel() supporting all 3 providers
- Created 4 prompt template files in infrastructure/prompts/ with coach override support
- Added GroceryList, MorningPrepGuide domain types; updated both port interfaces
- Created AIPlanGeneratorAdapter and AINutritionPlanGeneratorAdapter using generateObject + Zod
- Deleted old OpenAIPlanGeneratorAdapter and OpenAINutritionPlanGeneratorAdapter
- Updated server.ts DI wiring — no more OpenAI client, uses AIModelConfig
- Created ADR-011 documenting the decision
- Build has pre-existing type errors (Prisma, otel, saga handlers) unrelated to this migration
- Zero type errors in all new files
### 2026-05-19 15:36
2026-05-19: Built the complete Pensacola.Fit client mobile app (43 new files, 4 updated). Key patterns:
- ThemeProvider wraps entire app, fetches BrandingConfig from /api/branding, falls back to defaults
- 5-tab navigation: Home, Workouts, Nutrition, Progress, Profile
- GroceryList and MorningPrepGuide are the unique selling features with checkable items, animations, category grouping
- All data hooks use TanStack React Query with auth tokens from AuthContext
- SVG-dependent components (MacroCircle, ComplianceDonut, MeasurementGraph) rewritten to pure RN due to missing deps
- Offline support via AsyncStorage queue and cache with useOfflineSync hook
- Reusable UI kit: Button (4 variants), Card, Input, Badge (5 variants), ProgressBar, Timer, CelebrationAnimation
### 2026-05-19 15:36
Coach dashboard built with 18 routes. Key notes: 1) No tsconfig.json existed — created one with @/* path alias; 2) zod not installed — added it; 3) @hookform/resolvers v5 has type incompatibility with zod — fixed with `as any` casts on zodResolver calls in auth/login, auth/signup, onboard pages; 4) Firebase init crashes during SSR/prerender when env vars missing — updated firebase.ts to use placeholder config during SSR; 5) All pages under /dashboard/settings/ provide real UI: branding (color pickers + live preview), gym (team + locations), profile (specialties/certs/AI prefs), billing (plans + history).
### 2026-05-19 15:38
Backend API expansion: Refactored monolithic server.ts into 14 route modules following hexagonal architecture. Created 5 shared middleware files (auth, requireRole, validate, upload, errorHandler). New modules: branding, exercise, habit, messaging, calendar, payment, challenge, integration, notification, ai-builder. Expanded existing: user, workout, nutrition, progress. All modules have Zod validators, Prisma adapters, and proper error handling. server.ts reduced from ~327 to ~130 lines. tsc --noEmit passes with zero errors. Build (tsc + tsc-alias) has pre-existing config issue (noEmit:true + missing outDir). Stripe webhook route placed before global JSON parser for raw body handling.
### 2026-05-19 17:58
Stripe integration: Stripe SDK v22.1.1 uses snake_case for all resource properties (current_period_start, current_period_end, cancel_at_period_end, canceled_at, trial_end, payment_intent). In API version 2025-03-31.basil, current_period_start/end moved from Subscription to SubscriptionItem (subscription.items.data[0]). Invoice payment_intent is a string | Stripe.PaymentIntent union. Webhook handlers need express.raw({ type: 'application/json' }) mounted BEFORE express.json(). The stripeCustomerId field needs to be unique on User model.


## 2026-05-19 15:00
AI pipeline migration to Vercel AI SDK completed:
- Added ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google to package.json
- Created ai-provider.ts factory with getAIModel() supporting all 3 providers
- Created 4 prompt template files in infrastructure/prompts/ with coach override support
- Added GroceryList, MorningPrepGuide domain types; updated both port interfaces
- Created AIPlanGeneratorAdapter and AINutritionPlanGeneratorAdapter using generateObject + Zod
- Deleted old OpenAIPlanGeneratorAdapter and OpenAINutritionPlanGeneratorAdapter
- Updated server.ts DI wiring — no more OpenAI client, uses AIModelConfig
- Created ADR-011 documenting the decision
- Build has pre-existing type errors (Prisma, otel, saga handlers) unrelated to this migration
- Zero type errors in all new files
### 2026-05-19 15:36
2026-05-19: Built the complete Pensacola.Fit client mobile app (43 new files, 4 updated). Key patterns:
- ThemeProvider wraps entire app, fetches BrandingConfig from /api/branding, falls back to defaults
- 5-tab navigation: Home, Workouts, Nutrition, Progress, Profile
- GroceryList and MorningPrepGuide are the unique selling features with checkable items, animations, category grouping
- All data hooks use TanStack React Query with auth tokens from AuthContext
- SVG-dependent components (MacroCircle, ComplianceDonut, MeasurementGraph) rewritten to pure RN due to missing deps
- Offline support via AsyncStorage queue and cache with useOfflineSync hook
- Reusable UI kit: Button (4 variants), Card, Input, Badge (5 variants), ProgressBar, Timer, CelebrationAnimation
### 2026-05-19 15:36
Coach dashboard built with 18 routes. Key notes: 1) No tsconfig.json existed — created one with @/* path alias; 2) zod not installed — added it; 3) @hookform/resolvers v5 has type incompatibility with zod — fixed with `as any` casts on zodResolver calls in auth/login, auth/signup, onboard pages; 4) Firebase init crashes during SSR/prerender when env vars missing — updated firebase.ts to use placeholder config during SSR; 5) All pages under /dashboard/settings/ provide real UI: branding (color pickers + live preview), gym (team + locations), profile (specialties/certs/AI prefs), billing (plans + history).
### 2026-05-19 15:38
Backend API expansion: Refactored monolithic server.ts into 14 route modules following hexagonal architecture. Created 5 shared middleware files (auth, requireRole, validate, upload, errorHandler). New modules: branding, exercise, habit, messaging, calendar, payment, challenge, integration, notification, ai-builder. Expanded existing: user, workout, nutrition, progress. All modules have Zod validators, Prisma adapters, and proper error handling. server.ts reduced from ~327 to ~130 lines. tsc --noEmit passes with zero errors. Build (tsc + tsc-alias) has pre-existing config issue (noEmit:true + missing outDir). Stripe webhook route placed before global JSON parser for raw body handling.


## 2026-05-19 15:00
AI pipeline migration to Vercel AI SDK completed:
- Added ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google to package.json
- Created ai-provider.ts factory with getAIModel() supporting all 3 providers
- Created 4 prompt template files in infrastructure/prompts/ with coach override support
- Added GroceryList, MorningPrepGuide domain types; updated both port interfaces
- Created AIPlanGeneratorAdapter and AINutritionPlanGeneratorAdapter using generateObject + Zod
- Deleted old OpenAIPlanGeneratorAdapter and OpenAINutritionPlanGeneratorAdapter
- Updated server.ts DI wiring — no more OpenAI client, uses AIModelConfig
- Created ADR-011 documenting the decision
- Build has pre-existing type errors (Prisma, otel, saga handlers) unrelated to this migration
- Zero type errors in all new files
### 2026-05-19 15:36
2026-05-19: Built the complete Pensacola.Fit client mobile app (43 new files, 4 updated). Key patterns:
- ThemeProvider wraps entire app, fetches BrandingConfig from /api/branding, falls back to defaults
- 5-tab navigation: Home, Workouts, Nutrition, Progress, Profile
- GroceryList and MorningPrepGuide are the unique selling features with checkable items, animations, category grouping
- All data hooks use TanStack React Query with auth tokens from AuthContext
- SVG-dependent components (MacroCircle, ComplianceDonut, MeasurementGraph) rewritten to pure RN due to missing deps
- Offline support via AsyncStorage queue and cache with useOfflineSync hook
- Reusable UI kit: Button (4 variants), Card, Input, Badge (5 variants), ProgressBar, Timer, CelebrationAnimation
### 2026-05-19 15:36
Coach dashboard built with 18 routes. Key notes: 1) No tsconfig.json existed — created one with @/* path alias; 2) zod not installed — added it; 3) @hookform/resolvers v5 has type incompatibility with zod — fixed with `as any` casts on zodResolver calls in auth/login, auth/signup, onboard pages; 4) Firebase init crashes during SSR/prerender when env vars missing — updated firebase.ts to use placeholder config during SSR; 5) All pages under /dashboard/settings/ provide real UI: branding (color pickers + live preview), gym (team + locations), profile (specialties/certs/AI prefs), billing (plans + history).


## 2026-05-19 15:00
AI pipeline migration to Vercel AI SDK completed:
- Added ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google to package.json
- Created ai-provider.ts factory with getAIModel() supporting all 3 providers
- Created 4 prompt template files in infrastructure/prompts/ with coach override support
- Added GroceryList, MorningPrepGuide domain types; updated both port interfaces
- Created AIPlanGeneratorAdapter and AINutritionPlanGeneratorAdapter using generateObject + Zod
- Deleted old OpenAIPlanGeneratorAdapter and OpenAINutritionPlanGeneratorAdapter
- Updated server.ts DI wiring — no more OpenAI client, uses AIModelConfig
- Created ADR-011 documenting the decision
- Build has pre-existing type errors (Prisma, otel, saga handlers) unrelated to this migration
- Zero type errors in all new files
### 2026-05-19 15:36
2026-05-19: Built the complete Pensacola.Fit client mobile app (43 new files, 4 updated). Key patterns:
- ThemeProvider wraps entire app, fetches BrandingConfig from /api/branding, falls back to defaults
- 5-tab navigation: Home, Workouts, Nutrition, Progress, Profile
- GroceryList and MorningPrepGuide are the unique selling features with checkable items, animations, category grouping
- All data hooks use TanStack React Query with auth tokens from AuthContext
- SVG-dependent components (MacroCircle, ComplianceDonut, MeasurementGraph) rewritten to pure RN due to missing deps
- Offline support via AsyncStorage queue and cache with useOfflineSync hook
- Reusable UI kit: Button (4 variants), Card, Input, Badge (5 variants), ProgressBar, Timer, CelebrationAnimation


## 2026-05-19 15:00
AI pipeline migration to Vercel AI SDK completed:
- Added ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google to package.json
- Created ai-provider.ts factory with getAIModel() supporting all 3 providers
- Created 4 prompt template files in infrastructure/prompts/ with coach override support
- Added GroceryList, MorningPrepGuide domain types; updated both port interfaces
- Created AIPlanGeneratorAdapter and AINutritionPlanGeneratorAdapter using generateObject + Zod
- Deleted old OpenAIPlanGeneratorAdapter and OpenAINutritionPlanGeneratorAdapter
- Updated server.ts DI wiring — no more OpenAI client, uses AIModelConfig
- Created ADR-011 documenting the decision
- Build has pre-existing type errors (Prisma, otel, saga handlers) unrelated to this migration
- Zero type errors in all new files


## MANUAL
<!-- User content. Never auto-pruned. -->

