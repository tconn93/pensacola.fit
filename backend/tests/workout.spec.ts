import { describe, it, expect, vi, beforeEach } from 'vitest';
import OpenAI from 'openai';
import { OpenAIPlanGeneratorAdapter } from '../src/modules/workout/infrastructure/adapters/OpenAIPlanGeneratorAdapter.js';
import type { GenerateInput } from '../src/modules/workout/domain/ports/PlanGeneratorPort.js';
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

describe('OpenAIPlanGeneratorAdapter', () => {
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
          name: 'Beginner Weight Loss Plan',
          description: '4-week full body plan',
          exercises: [{ name: 'Squats', sets: 3, reps: '10-12', restSeconds: 60 }],
          schedule: { durationWeeks: 4, days: [{ dayOfWeek: 1, workouts: ['Squats'] }] },
        }),
      },
    }],
  };

  it('generates plan successfully', async () => {
    mockGenerate.mockResolvedValue(mockResponse as any);

    const adapter = new OpenAIPlanGeneratorAdapter(mockOpenAI as any);
    const plan = await adapter.generate(input);

    expect(plan.name).toBe('Beginner Weight Loss Plan');
    expect(plan.userId).toBe('user123');
    expect(mockGenerate).toHaveBeenCalledOnce();
  });

  it('throws on no content', async () => {
    mockGenerate.mockResolvedValue({ choices: [{ message: { content: null } }] } as any);

    const adapter = new OpenAIPlanGeneratorAdapter(mockOpenAI as any);
    await expect(adapter.generate(input)).rejects.toThrow('No content from OpenAI');
  });

  it('throws on invalid JSON parse', async () => {
    mockGenerate.mockResolvedValue({
      choices: [{ message: { content: 'invalid json {' } }]
    } as any);

    const adapter = new OpenAIPlanGeneratorAdapter(mockOpenAI as any);
    await expect(adapter.generate(input)).rejects.toThrow('Invalid JSON');
  });
});

describe('PrismaWorkoutAdapter', () => {
  // Integration tests would use test DB
  // Unit mocks PrismaClient
  it('placeholder for repo tests', () => {
    expect(true).toBe(true);
  });
});