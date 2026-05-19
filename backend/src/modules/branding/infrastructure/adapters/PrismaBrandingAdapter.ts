/**
 * Prisma adapter for BrandingRepositoryPort.
 */
import { PrismaClient } from '@prisma/client';
import type { BrandingRepositoryPort } from '../../domain/ports/BrandingRepositoryPort.js';
import type { BrandingConfig } from '../../domain/entities/BrandingConfig.js';

export class PrismaBrandingAdapter implements BrandingRepositoryPort {
  constructor(private prisma: PrismaClient) {}

  async findByGymId(gymId: string): Promise<BrandingConfig | null> {
    const record = await this.prisma.brandingConfig.findUnique({ where: { gymId } });
    if (!record) return null;
    return record as unknown as BrandingConfig;
  }

  async upsert(gymId: string, data: Partial<BrandingConfig>, tx?: unknown): Promise<BrandingConfig> {
    const client = tx ? (tx as PrismaClient) : this.prisma;
    const record = await client.brandingConfig.upsert({
      where: { gymId },
      update: data as any,
      create: {
        gymId,
        appName: (data as any).appName || 'Pensacola.Fit',
      } as any,
    });
    return record as unknown as BrandingConfig;
  }

  async updateLogo(gymId: string, logoUrl: string, tx?: unknown): Promise<void> {
    const client = tx ? (tx as PrismaClient) : this.prisma;
    await client.brandingConfig.upsert({
      where: { gymId },
      update: { logoUrl },
      create: { gymId, appName: 'Pensacola.Fit', logoUrl },
    });
  }

  async updateSplash(gymId: string, splashUrl: string, tx?: unknown): Promise<void> {
    const client = tx ? (tx as PrismaClient) : this.prisma;
    await client.brandingConfig.upsert({
      where: { gymId },
      update: { splashUrl },
      create: { gymId, appName: 'Pensacola.Fit', splashUrl },
    });
  }
}
