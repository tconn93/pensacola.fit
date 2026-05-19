/**
 * Prisma adapter for ExerciseRepositoryPort.
 */
import { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import type { ExerciseRepositoryPort } from '../../domain/ports/ExerciseRepositoryPort.js';
import type { ExerciseDefinition } from '../../domain/entities/ExerciseDefinition.js';

export class PrismaExerciseAdapter implements ExerciseRepositoryPort {
  constructor(private prisma: PrismaClient) {}

  async search(params: {
    query?: string;
    muscleGroups?: string[];
    difficulty?: string;
    coachId?: string;
    limit?: number;
    cursor?: string;
  }): Promise<{ data: ExerciseDefinition[]; nextCursor: string | null }> {
    const { query, muscleGroups, difficulty, coachId, limit = 20, cursor } = params;
    const where: any = {};

    if (query) where.name = { contains: query, mode: 'insensitive' };
    if (muscleGroups?.length) where.muscleGroups = { hasSome: muscleGroups };
    if (difficulty) where.difficulty = difficulty;

    // Show global exercises + coach's custom exercises
    if (coachId) {
      where.OR = [
        { isCustom: false },
        { coachId },
      ];
    } else {
      where.isCustom = false;
    }

    const records = await this.prisma.exercise.findMany({
      where,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit,
      orderBy: { name: 'asc' },
    });

    const nextCursor = records.length === limit ? records[records.length - 1].id : null;
    return {
      data: records as unknown as ExerciseDefinition[],
      nextCursor,
    };
  }

  async findById(id: string): Promise<ExerciseDefinition | null> {
    const record = await this.prisma.exercise.findUnique({ where: { id } });
    return record as unknown as ExerciseDefinition | null;
  }

  async create(data: Omit<ExerciseDefinition, 'id' | 'createdAt' | 'updatedAt'>, tx?: unknown): Promise<ExerciseDefinition> {
    const client = tx ? (tx as PrismaClient) : this.prisma;
    const record = await client.exercise.create({
      data: data as Prisma.ExerciseCreateInput,
    });
    return record as unknown as ExerciseDefinition;
  }

  async update(id: string, data: Partial<ExerciseDefinition>, tx?: unknown): Promise<ExerciseDefinition> {
    const client = tx ? (tx as PrismaClient) : this.prisma;
    const record = await client.exercise.update({
      where: { id },
      data: data as Prisma.ExerciseUpdateInput,
    });
    return record as unknown as ExerciseDefinition;
  }
}
