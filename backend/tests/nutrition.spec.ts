import { describe, it, expect, vi, beforeEach } from 'vitest';
import OpenAI from 'openai';
import { OpenAINutritionPlanGeneratorAdapter } from '../src/modules/nutrition/infrastructure/adapters/OpenAINutritionPlanGeneratorAdapter.js';
import type { GenerateInput } from '../src/modules/nutrition/domain/ports/NutritionPlanGeneratorPort.js';
import type { Profile } from '../src/domain/types.js';

vi.mock('openai');

const mockOpenAI = new OpenAI({} as any);
vi.mocked(OpenAI).mockImplementation(() => ({
  chat: {
    completions: {
      create: vi.fn(),
    },
  },
} as any));

describe('OpenAINutritionPlanGeneratorAdapter', () => {
  const mockGenerate = vi.mocked((mockOpenAI.chat.completions.create as any));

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

  const mockResponse = {
    choices: [{
      message: {
        content: JSON.stringify({
          name: 'Beginner Nutrition Plan',
          meals: [{ name: 'Breakfast', ingredients: ['oats'], calories: 400, macros: {proteinG:25, carbsG:50, fatG:10}, instructions: 'cook' }],
          groceryList: ['oats 1kg'],
          schedule: { durationDays: 7, dailyMeals: [{ day: 1, meals: ['Breakfast'] }] },
        }),
      },
    }],
  };

  it('generates plan successfully', async () => {
    mockGenerate.mockResolvedValue(mockResponse as any);

    const adapter = new OpenAINutritionPlanGeneratorAdapter(mockOpenAI as any);
    const plan = await adapter.generate(input);

    expect(plan.name).toBe('Beginner Nutrition Plan');
    expect(plan.userId).toBe('user123');
    expect(mockGenerate).toHaveBeenCalledOnce();
  });

  it('throws on no content', async () => {
    mockGenerate.mockResolvedValue({ choices: [{ message: { content: null } }] } as any);

    const adapter = new OpenAINutritionPlanGeneratorAdapter(mockOpenAI as any);
    await expect(adapter.generate(input)).rejects.toThrow('No content from OpenAI');
  });

  it('throws on invalid JSON parse', async () => {
    mockGenerate.mockResolvedValue({
      choices: [{ message: { content: 'invalid json {' } }]
    } as any);

    const adapter = new OpenAINutritionPlanGeneratorAdapter(mockOpenAI as any);
    await expect(adapter.generate(input)).rejects.toThrow('Invalid JSON');
  });
});

describe('PrismaNutritionAdapter', () => {
  // Integration tests would use test DB
  // Unit mocks PrismaClient
  it('placeholder for repo tests', () => {
    expect(true).toBe(true);
  });
});
