/**
 * Repository port for Exercise library CRUD.
 */
import type { ExerciseDefinition } from '../entities/ExerciseDefinition.js';

export interface ExerciseRepositoryPort {
  search(params: { query?: string; muscleGroups?: string[]; difficulty?: string; coachId?: string; limit?: number; cursor?: string }): Promise<{ data: ExerciseDefinition[]; nextCursor: string | null }>;
  findById(id: string): Promise<ExerciseDefinition | null>;
  create(data: Omit<ExerciseDefinition, 'id' | 'createdAt' | 'updatedAt'>, tx?: unknown): Promise<ExerciseDefinition>;
  update(id: string, data: Partial<ExerciseDefinition>, tx?: unknown): Promise<ExerciseDefinition>;
}
