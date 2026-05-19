# ADR-011: Migrate AI Pipeline to Vercel AI SDK for Multi-Provider Support

## Status
Accepted

## Date
2026-05-19

## Context
ADR-003 locked us into OpenAI via the `openai` npm package. As we scale to multiple coaches and tenants, each coach (and their clients) may prefer a different AI provider — OpenAI, Anthropic Claude, or Google Gemini. Hard-coding one provider limits platform appeal and creates vendor risk.

The Vercel AI SDK (`ai` + provider packages) abstracts all three providers behind a unified `generateText` / `generateObject` / `streamText` API with first-class Zod schema support for structured JSON output. This is strictly better than hand-rolling JSON-mode prompts for each provider.

## Decision

### 1. Migrate to the Vercel AI SDK
Replace direct `openai` package calls with the Vercel AI SDK (`ai` v4.x) and its provider packages:

| Package | Purpose |
|---------|---------|
| `ai` | Core SDK: `generateObject`, `generateText`, `streamText` |
| `@ai-sdk/openai` | OpenAI provider (GPT-4o-mini, GPT-4o) |
| `@ai-sdk/anthropic` | Anthropic provider (Claude Sonnet 4, Claude Opus 4) |
| `@ai-sdk/google` | Google provider (Gemini 2.0 Flash, Gemini 2.5 Pro) |

### 2. Provider Factory Pattern
A single factory function (`getAIModel`) in `src/infrastructure/ai-provider.ts` resolves a `LanguageModelV1` from a provider string + API key. Environment variables drive defaults:

- `AI_PROVIDER` — `'openai'` (default), `'anthropic'`, or `'google'`
- `AI_MODEL` — optional override for the provider's default model

API keys per provider:
- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY`
- `GOOGLE_GENERATIVE_AI_API_KEY`

Each coach/tenant can be configured with their own provider preference, stored in the coach profile and threaded through to the adapter at request time.

### 3. Structured Output with Zod + generateObject
Instead of `response_format: { type: 'json_object' }` and manual `JSON.parse`, all AI adapters use `generateObject` with Zod schemas. The Vercel AI SDK handles provider-specific JSON mode (tool-use for Anthropic, native JSON for OpenAI, etc.) and guarantees a typed return value.

**Workout plan schema example:**
```typescript
const AIWorkoutPlanSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  exercises: z.array(z.object({
    name: z.string(),
    sets: z.number(),
    reps: z.string(),
    restSeconds: z.number(),
    videoUrl: z.string().optional(),
    notes: z.string().optional(),
  })),
  schedule: z.object({
    durationWeeks: z.number(),
    days: z.array(z.object({
      dayOfWeek: z.number(),
      workouts: z.array(z.string()),
    })),
  }),
});
```

### 4. Configurable Prompt Templates
Prompts are extracted to `src/infrastructure/prompts/` as pure functions that build system + user prompt strings from profile data. Coaches can override the system prompt, prepend/append user instructions, or inject extra context — without touching adapter code.

Template files:
- `workout-generation.ts` — Workout plan generation
- `meal-plan-generation.ts` — Meal plan generation
- `grocery-list-generation.ts` — Grocery list from meal plan
- `morning-prep-guide.ts` — Daily morning prep tasks from dinner recipes

### 5. Expanded Nutrition Pipeline
The `NutritionPlanGeneratorPort` now includes two additional methods:

- `generateGroceryList(mealPlan)` → categorized, quantified grocery list with cost estimates and healthy swaps
- `generateMorningPrep(mealPlan)` → daily 2-4 task morning prep guide (<5min per task)

These enable the full "meal plan → shopping list → prep guide" flow requested in the product spec.

## Consequences

### Positive
- **Provider flexibility**: Coaches can use their preferred AI provider. Clients can switch without code changes.
- **Type-safe structured output**: Zod schemas catch malformed AI responses at the boundary.
- **Vendor independence**: Not locked to OpenAI. Easy to add new providers (Mistral, Groq, etc.) via additional `@ai-sdk/*` packages.
- **Streaming support ready**: `streamObject` / `streamText` are drop-in for future conversational coach UI.
- **Better prompt management**: Coaches can customize AI behavior through prompt overrides without forking adapters.

### Negative
- **New dependency**: Four additional npm packages increase supply-chain surface. Mitigated by Vercel's maintenance track record.
- **Migration overhead**: Existing OpenAI-only deployments need to set `AI_PROVIDER=openai` (the default) for zero-config backward compatibility.
- **Provider API key management**: Coaches using non-OpenAI providers must supply their own API keys. Mitigated by a platform-level default with per-coach overrides.

### Risks
- **Provider behavior differences**: Prompt engineering may need tuning per provider. Mitigated by coach-customizable prompt overrides.
- **Cost variance**: Claude Opus is ~15x more expensive than GPT-4o-mini. Mitigated by defaulting to cost-effective models (GPT-4o-mini, Claude Sonnet, Gemini Flash) and documenting costs.

## Cost Comparison (per 1M tokens, approximate)

| Provider | Model | Input | Output |
|----------|-------|-------|--------|
| OpenAI | gpt-4o-mini | $0.15 | $0.60 |
| Anthropic | claude-sonnet-4-20250514 | $3.00 | $15.00 |
| Google | gemini-2.0-flash | $0.10 | $0.40 |

## Streaming Strategy
Phase 1 (current): `generateObject` for batch generation. Phase 2 (coach UI v2): `streamObject` for real-time partial results during plan generation, enabling the conversational coach experience described in the product spec.

## References
- [Vercel AI SDK Documentation](https://sdk.vercel.ai/)
- [ADR-003: Use OpenAI GPT-4o-mini](./003-ai-openai.md)
- [ADR-005: Saga Outbox Pattern](./005-bullmq-saga.md)
- PLAN.md — AI Features section
