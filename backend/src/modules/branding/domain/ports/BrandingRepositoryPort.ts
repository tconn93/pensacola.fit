/**
 * Repository port for BrandingConfig CRUD.
 */
import type { BrandingConfig } from '../entities/BrandingConfig.js';

export interface BrandingRepositoryPort {
  findByGymId(gymId: string): Promise<BrandingConfig | null>;
  upsert(gymId: string, data: Partial<BrandingConfig>, tx?: unknown): Promise<BrandingConfig>;
  updateLogo(gymId: string, logoUrl: string, tx?: unknown): Promise<void>;
  updateSplash(gymId: string, splashUrl: string, tx?: unknown): Promise<void>;
}
