import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OnboardUserUseCase } from '../src/modules/user/application/use-cases/OnboardUserUseCase.js';
import type { UserRepositoryPort } from '../src/modules/user/domain/ports/UserRepositoryPort.js';
import type { OutboxRepositoryPort, OutboxEventPayload } from '../src/domain/ports/OutboxRepositoryPort.js';
import type { UserProfile } from '../src/modules/user/domain/entities/UserProfile.js';
import { PrismaClient } from '@prisma/client';

// Sample valid profile
const validProfileInput = {
  name: 'John Doe',
  age: 30,
  weightKg: 80,
  heightCm: 180,
  goals: ['loseWeight', 'buildMuscle'],
  fitnessLevel: 'intermediate' as const,
  preferences: { equipment: 'gym' }
};

describe('OnboardUserUseCase', () => {
  let useCase: OnboardUserUseCase;
  let mockUserRepo: vi.MockedObject<UserRepositoryPort>;
  let mockOutboxRepo: jest.MockedObject<OutboxRepositoryPort>; // vi.Mocked
  let mockPrisma: {
    $transaction: vi.Mock<[ (txClient: any) => Promise<void> ], [Promise<void>]>;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockUserRepo = {
      saveProfile: vi.fn(),
      getProfile: vi.fn(),
    } as any;

    mockOutboxRepo = {
      save: vi.fn(),
    } as any;

    mockPrisma = {
      $transaction: vi.fn(),
    };

    useCase = new OnboardUserUseCase(mockUserRepo, mockOutboxRepo, mockPrisma as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('happy path', () => {
    it('should validate input, save profile, publish outbox event, and return success', async () => {
      const userId = 'test-uid-123';
      const txMock = { /* mock tx client */ };

      mockPrisma.$transaction.mockImplementation(async (txFn: any) => {
        await txFn(txMock);
      });

      const result = await useCase.execute(userId, validProfileInput);

      expect(result).toEqual({
        success: true,
        plansStatus: 'generating',
        userId,
      });

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mockUserRepo.saveProfile).toHaveBeenCalledTimes(1);
      expect(mockUserRepo.saveProfile).toHaveBeenNthCalledWith(1, userId, expect.objectContaining(validProfileInput), txMock);
      expect(mockOutboxRepo.save).toHaveBeenCalledTimes(1);
      const expectedEvent: OutboxEventPayload = {
        aggregateId: userId,
        type: 'GENERATE_WORKOUT',
        payload: expect.objectContaining({
          profile: expect.objectContaining(validProfileInput),
        }),
      };
      expect(mockOutboxRepo.save).toHaveBeenNthCalledWith(1, expectedEvent, txMock);
    });
  });

  describe('validation errors', () => {
    it('should throw ZodError on empty name', async () => {
      const invalidInput = { name: '   ', age: 30, weightKg: 80, heightCm: 180, goals: ['loseWeight'], fitnessLevel: 'intermediate' };
      await expect(useCase.execute('uid', invalidInput)).rejects.toThrow(/Name cannot be empty/);
    });

    it('should throw ZodError on invalid age', async () => {
      const invalidInput = { name: 'John', age: 5, weightKg: 80, heightCm: 180, goals: ['loseWeight'], fitnessLevel: 'intermediate' };
      await expect(useCase.execute('uid', invalidInput)).rejects.toMatchObject({ name: 'ZodError' });
    });

    it('should throw ZodError on invalid fitnessLevel', async () => {
      const invalidInput = { name: 'John', age: 30, weightKg: 80, heightCm: 180, goals: ['loseWeight'], fitnessLevel: 'expert' as any };
      await expect(useCase.execute('uid', invalidInput)).rejects.toThrow(/fitnessLevel/);
    });

    it('should throw ZodError on missing goals', async () => {
      const invalidInput = { name: 'John', age: 30, weightKg: 80, heightCm: 180, goals: [], fitnessLevel: 'intermediate' };
      await expect(useCase.execute('uid', invalidInput)).rejects.toThrow(/goals/);
    });
  });

  describe('transaction failures', () => {
    it('should fail if userRepo.saveProfile throws (e.g., user not found P2025)', async () => {
      const userId = 'uid';
      const error = new Error('User not found');
      (mockUserRepo.saveProfile as any).mockRejectedValue(error);

      const txMock = {};
      mockPrisma.$transaction.mockImplementation(async (txFn: any) => {
        await txFn(txMock);
      });

      await expect(useCase.execute(userId, validProfileInput)).rejects.toThrow('User not found');
      expect(mockOutboxRepo.save).not.toHaveBeenCalled(); // no outbox if profile save fails
    });

    it('should fail if Prisma $transaction fails', async () => {
      mockPrisma.$transaction.mockRejectedValue(new Error('DB transaction failed'));

      await expect(useCase.execute('uid', validProfileInput)).rejects.toThrow('DB transaction failed');
      expect(mockUserRepo.saveProfile).not.toHaveBeenCalled();
    });
  });

  describe('edge cases', () => {
    it('should handle optional preferences', async () => {
      const profileWithoutPrefs = { name: 'Jane', age: 25, weightKg: 60, heightCm: 165, goals: ['toneBody'], fitnessLevel: 'beginner' };
      // ... mock tx success
      mockPrisma.$transaction.mockImplementation(async (txFn: any) => txFn({}));
      await expect(useCase.execute('uid', profileWithoutPrefs)).resolves.not.toThrow();
    });
  });
});

// Unit tests for adapters (mock PrismaClient)
describe('PrismaUserAdapter', () => {
  let mockPrismaClient: any;
  let adapter: any;

  beforeEach(async () => {
    mockPrismaClient = {
      user: {
        update: vi.fn(),
        findUnique: vi.fn(),
      },
    };
    const mod = await import('../src/modules/user/infrastructure/adapters/PrismaUserAdapter.js');
    adapter = new mod.PrismaUserAdapter(mockPrismaClient);
  });

  it('saveProfile should call prisma.user.update', async () => {
    const userId = 'uid';
    const profile: UserProfile = validProfileInput;

    await adapter.saveProfile(userId, profile);

    expect(mockPrismaClient.user.update).toHaveBeenCalledWith({
      where: { firebaseUid: userId },
      data: { profile },
    });
  });

  it('getProfile should return profile or null', async () => {
    const userId = 'uid';
    const mockProfile: UserProfile = validProfileInput;
    mockPrismaClient.user.findUnique.mockResolvedValue({ profile: mockProfile });

    const result = await adapter.getProfile(userId);

    expect(result).toEqual(mockProfile);
    expect(mockPrismaClient.user.findUnique).toHaveBeenCalledWith({
      where: { firebaseUid: userId },
      select: { profile: true },
    });
  });

  it('getProfile should return null if no profile', async () => {
    mockPrismaClient.user.findUnique.mockResolvedValue(null);
    const result = await adapter.getProfile('uid');
    expect(result).toBeNull();
  });
});

describe('PrismaOutboxAdapter', () => {
  let mockPrismaClient: any;
  let adapter: any;

  beforeEach(async () => {
    mockPrismaClient = {
      outboxEvent: {
        create: vi.fn().mockResolvedValue({ id: 'event-123' }),
      },
    };
    const mod2 = await import('../src/modules/user/infrastructure/adapters/PrismaOutboxAdapter.js');
    adapter = new mod2.PrismaOutboxAdapter(mockPrismaClient);
  });

  it('save should create outboxEvent', async () => {
    const event: OutboxEventPayload = {
      aggregateId: 'uid',
      type: 'TEST',
      payload: { test: true },
    };

    await adapter.save(event);

    expect(mockPrismaClient.outboxEvent.create).toHaveBeenCalledWith({
      data: {
        aggregateId: event.aggregateId,
        type: event.type,
        payload: event.payload,
        status: 'PENDING',
        attempts: 0,
      },
    });
  });
});
