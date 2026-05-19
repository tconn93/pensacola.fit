/**
 * AI Provider Factory for Vercel AI SDK (ADR-011).
 *
 * Returns the correct LanguageModelV1 for generateText/generateObject/streamText
 * based on provider string. Supports OpenAI, Anthropic, and Google.
 *
 * Default provider and models are configurable via environment:
 *   AI_PROVIDER = 'openai' | 'anthropic' | 'google'   (default: 'openai')
 *   AI_MODEL    = override for the provider's default model
 *
 * API keys are resolved per provider:
 *   openai    → OPENAI_API_KEY
 *   anthropic → ANTHROPIC_API_KEY
 *   google    → GOOGLE_GENERATIVE_AI_API_KEY
 */
import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import type { LanguageModelV1 } from 'ai';

export type AIProvider = 'openai' | 'anthropic' | 'google';

export interface AIModelConfig {
  /** Which provider to use. Falls back to process.env.AI_PROVIDER, then 'openai'. */
  provider?: AIProvider;
  /** Provider API key. Falls back to the standard env var for that provider. */
  apiKey?: string;
  /** Model identifier (e.g. 'gpt-4o-mini', 'claude-sonnet-4-20250514', 'gemini-2.0-flash'). Falls back to env AI_MODEL, then provider default. */
  model?: string;
}

/** Sensible defaults per provider so callers don't need to specify a model. */
const DEFAULT_MODELS: Record<AIProvider, string> = {
  openai: 'gpt-4o-mini',
  anthropic: 'claude-sonnet-4-20250514',
  google: 'gemini-2.0-flash',
};

/** Standard environment-variable names for each provider's API key. */
const API_KEY_ENV_VARS: Record<AIProvider, string> = {
  openai: 'OPENAI_API_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  google: 'GOOGLE_GENERATIVE_AI_API_KEY',
};

function resolveApiKey(provider: AIProvider, explicitKey?: string): string {
  if (explicitKey) return explicitKey;
  const envKey = process.env[API_KEY_ENV_VARS[provider]];
  if (!envKey) {
    throw new Error(
      `No API key for provider "${provider}". Set ${API_KEY_ENV_VARS[provider]} or pass apiKey explicitly.`,
    );
  }
  return envKey;
}

function resolveModel(provider: AIProvider, explicitModel?: string): string {
  return explicitModel || process.env.AI_MODEL || DEFAULT_MODELS[provider];
}

/**
 * Returns a Vercel AI SDK LanguageModelV1 for the requested provider.
 *
 * @example
 *   const model = getAIModel({ provider: 'openai', apiKey: process.env.OPENAI_API_KEY });
 *   const model = getAIModel({ provider: 'anthropic', model: 'claude-sonnet-4-20250514' });
 *   const model = getAIModel({}); // uses AI_PROVIDER env or 'openai' default
 */
export function getAIModel(config: AIModelConfig = {}): LanguageModelV1 {
  const provider: AIProvider = config.provider ||
    (process.env.AI_PROVIDER as AIProvider | undefined) ||
    'openai';

  const apiKey = resolveApiKey(provider, config.apiKey);
  const model = resolveModel(provider, config.model);

  switch (provider) {
    case 'openai': {
      const openai = createOpenAI({ apiKey, compatibility: 'strict' });
      return openai.chat(model);
    }
    case 'anthropic': {
      const anthropic = createAnthropic({ apiKey });
      return anthropic(model);
    }
    case 'google': {
      const google = createGoogleGenerativeAI({ apiKey });
      return google(model);
    }
    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
}
