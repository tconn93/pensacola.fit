/**
 * Vercel AI SDK adapter for NutritionPlanGeneratorPort (ADR-011).
 *
 * Replaces the direct OpenAI adapter. Uses generateObject for type-safe
 * structured JSON output with Zod schemas. Supports OpenAI, Anthropic, and Google
 * providers via the ai-provider factory.
 *
 * Also implements generateGroceryList and generateMorningPrep for the full
 * nutrition pipeline (meal plan → shopping list → daily prep tasks).
 */
import { generateObject } from 'ai';
import { z } from 'zod';
import crypto from 'node:crypto';
import { getAIModel } from '../../../../infrastructure/ai-provider.js';
import type { AIModelConfig } from '../../../../infrastructure/ai-provider.js';
import type { NutritionPlanGeneratorPort, GenerateInput } from '../../domain/ports/NutritionPlanGeneratorPort.js';
import type { MealPlan, GroceryList, MorningPrepGuide } from '../../../../domain/types.js';
import { buildMealPlanPrompts } from '../../../../infrastructure/prompts/meal-plan-generation.js';
import { buildGroceryListPrompts } from '../../../../infrastructure/prompts/grocery-list-generation.js';
import { buildMorningPrepPrompts } from '../../../../infrastructure/prompts/morning-prep-guide.js';

/** Zod schema for the AI-generated meal plan JSON. */
const AIMealPlanSchema = z.object({
  name: z.string().min(1),
  meals: z.array(
    z.object({
      name: z.string().min(1),
      ingredients: z.array(z.string().min(1)).min(1),
      calories: z.number().int().nonnegative(),
      macros: z.object({
        proteinG: z.number().int().nonnegative(),
        carbsG: z.number().int().nonnegative(),
        fatG: z.number().int().nonnegative(),
      }),
      instructions: z.string().optional(),
      prepTime: z.string().optional(),
      category: z.string().optional(),
    }),
  ).min(1),
  groceryList: z.array(z.string().min(1)).min(1),
  schedule: z.object({
    durationDays: z.number().int().positive(),
    dailyMeals: z.array(
      z.object({
        day: z.number().int().positive(),
        meals: z.array(z.string().min(1)).min(1),
      }),
    ).min(1),
  }),
});

/** Zod schema for the AI-generated grocery list JSON. */
const AIGroceryListSchema = z.object({
  categories: z.array(
    z.object({
      name: z.string().min(1),
      items: z.array(
        z.object({
          name: z.string().min(1),
          quantity: z.string().min(1),
          estimatedCost: z.number().nonnegative().optional(),
          healthySwap: z.string().optional(),
        }),
      ).min(1),
    }),
  ).min(1),
  totalEstimatedCost: z.number().nonnegative().optional(),
  tips: z.array(z.string().min(1)).optional(),
});

/** Zod schema for the AI-generated morning prep guide JSON. */
const AIMorningPrepSchema = z.object({
  dailyPrep: z.array(
    z.object({
      day: z.number().int().positive(),
      date: z.string().optional(),
      tasks: z.array(
        z.object({
          mealName: z.string().min(1),
          task: z.string().min(1),
          estimatedMinutes: z.number().int().positive(),
        }),
      ).min(1),
    }),
  ).min(1),
});

export class AINutritionPlanGeneratorAdapter implements NutritionPlanGeneratorPort {
  constructor(private readonly defaultConfig: AIModelConfig) {}

  async generate(input: GenerateInput): Promise<MealPlan> {
    const config = input.aiConfig ?? this.defaultConfig;
    const model = getAIModel(config);
    const { system, user } = buildMealPlanPrompts(input.profile);

    try {
      const { object: planJson } = await generateObject({
        model,
        schema: AIMealPlanSchema,
        system,
        prompt: user,
        temperature: 0.5,
      });

      const plan: MealPlan = {
        id: crypto.randomUUID(),
        userId: input.userId,
        name: planJson.name,
        meals: planJson.meals,
        groceryList: planJson.groceryList,
        schedule: planJson.schedule,
        status: 'DRAFT',
      };

      return plan;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown AI generation error';
      throw new Error(`AI meal plan generation failed: ${message}`, { cause: error });
    }
  }

  async generateGroceryList(mealPlan: MealPlan, aiConfig?: AIModelConfig): Promise<GroceryList> {
    const config = aiConfig ?? this.defaultConfig;
    const model = getAIModel(config);
    const { system, user } = buildGroceryListPrompts(mealPlan);

    try {
      const { object: result } = await generateObject({
        model,
        schema: AIGroceryListSchema,
        system,
        prompt: user,
        temperature: 0.3,
      });

      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown AI generation error';
      throw new Error(`Grocery list generation failed: ${message}`, { cause: error });
    }
  }

  async generateMorningPrep(mealPlan: MealPlan, aiConfig?: AIModelConfig): Promise<MorningPrepGuide> {
    const config = aiConfig ?? this.defaultConfig;
    const model = getAIModel(config);
    const { system, user } = buildMorningPrepPrompts(mealPlan);

    try {
      const { object: result } = await generateObject({
        model,
        schema: AIMorningPrepSchema,
        system,
        prompt: user,
        temperature: 0.3,
      });

      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown AI generation error';
      throw new Error(`Morning prep guide generation failed: ${message}`, { cause: error });
    }
  }
}
