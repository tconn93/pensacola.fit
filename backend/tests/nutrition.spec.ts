import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('ai', () => ({
  generateObject: vi.fn(),
}));

vi.mock('../src/infrastructure/ai-provider.js', () => ({
  getAIModel: vi.fn(() => 'mock-model'),
}));

import { generateObject } from 'ai';
import { AINutritionPlanGeneratorAdapter } from '../src/modules/nutrition/infrastructure/adapters/AINutritionPlanGeneratorAdapter.js';
import type { GenerateInput } from '../src/modules/nutrition/domain/ports/NutritionPlanGeneratorPort.js';
import type { Profile, MealPlan } from '../src/domain/types.js';

const mockConfig = { provider: 'openai' as const, apiKey: 'test-key', model: 'gpt-4o-mini' };

describe('AINutritionPlanGeneratorAdapter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const input: GenerateInput = {
    userId: 'user123',
    profile: {
      name: 'John Doe',
      age: 30,
      weightKg: 80,
      heightCm: 180,
      goals: ['loseWeight'],
      fitnessLevel: 'beginner',
    } as Profile,
  };

  it('generates meal plan successfully', async () => {
    vi.mocked(generateObject).mockResolvedValue({
      object: {
        name: 'Beginner Nutrition Plan',
        meals: [{ name: 'Breakfast', ingredients: ['oats'], calories: 400, macros: { proteinG: 25, carbsG: 50, fatG: 10 }, instructions: 'cook' }],
        groceryList: ['oats 1kg'],
        schedule: { durationDays: 7, dailyMeals: [{ day: 1, meals: ['Breakfast'] }] },
      },
    } as any);

    const adapter = new AINutritionPlanGeneratorAdapter(mockConfig);
    const plan = await adapter.generate(input);

    expect(plan.name).toBe('Beginner Nutrition Plan');
    expect(plan.userId).toBe('user123');
    expect(generateObject).toHaveBeenCalledOnce();
  });

  it('wraps AI errors', async () => {
    vi.mocked(generateObject).mockRejectedValue(new Error('API rate limit'));

    const adapter = new AINutritionPlanGeneratorAdapter(mockConfig);
    await expect(adapter.generate(input)).rejects.toThrow('AI meal plan generation failed');
  });
});

describe('PrismaNutritionAdapter', () => {
  it('placeholder for repo tests', () => {
    expect(true).toBe(true);
  });
});
