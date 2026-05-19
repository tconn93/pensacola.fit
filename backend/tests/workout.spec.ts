import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('ai', () => ({
  generateObject: vi.fn(),
}));

vi.mock('../src/infrastructure/ai-provider.js', () => ({
  getAIModel: vi.fn(() => 'mock-model'),
}));

import { generateObject } from 'ai';
import { AIPlanGeneratorAdapter } from '../src/modules/workout/infrastructure/adapters/AIPlanGeneratorAdapter.js';
import type { GenerateInput } from '../src/modules/workout/domain/ports/PlanGeneratorPort.js';
import type { Profile } from '../src/domain/types.js';

const mockConfig = { provider: 'openai' as const, apiKey: 'test-key', model: 'gpt-4o-mini' };

describe('AIPlanGeneratorAdapter', () => {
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

  it('generates plan successfully', async () => {
    vi.mocked(generateObject).mockResolvedValue({
      object: {
        name: 'Beginner Weight Loss Plan',
        description: '4-week full body plan',
        exercises: [{ name: 'Squats', sets: 3, reps: '10-12', restSeconds: 60 }],
        schedule: { durationWeeks: 4, days: [{ dayOfWeek: 1, workouts: ['Squats'] }] },
      },
    } as any);

    const adapter = new AIPlanGeneratorAdapter(mockConfig);
    const plan = await adapter.generate(input);

    expect(plan.name).toBe('Beginner Weight Loss Plan');
    expect(plan.userId).toBe('user123');
    expect(generateObject).toHaveBeenCalledOnce();
  });

  it('wraps AI errors', async () => {
    vi.mocked(generateObject).mockRejectedValue(new Error('API rate limit'));

    const adapter = new AIPlanGeneratorAdapter(mockConfig);
    await expect(adapter.generate(input)).rejects.toThrow('AI workout plan generation failed');
  });
});

describe('PrismaWorkoutAdapter', () => {
  it('placeholder for repo tests', () => {
    expect(true).toBe(true);
  });
});
