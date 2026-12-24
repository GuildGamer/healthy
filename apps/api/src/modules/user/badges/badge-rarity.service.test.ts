import { BADGE_CATALOGUE } from '@product/contract';
import { describe, expect, it, vi } from 'vitest';
import { BadgeRarityService } from './badge-rarity.service.js';

describe('BadgeRarityService.recompute', () => {
  it('writes holders over active members and counts a gold holder at every ladder level', async () => {
    const upsert = vi.fn(async () => ({}));
    const prisma = {
      userProfile: { count: vi.fn(async () => 12) },
      badgeAward: {
        findMany: vi.fn(async () => [{ badgeId: 'pushup_power', level: 3 }]),
      },
      badgeStat: { upsert },
    };

    const result = await new BadgeRarityService(prisma as never).recompute(
      new Date('2026-12-22T03:00:00.000Z'),
    );

    expect(result.activeMembers).toBe(12);
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { badgeId_level: { badgeId: 'pushup_power', level: 1 } },
        create: expect.objectContaining({ holders: 1, activeMembers: 12 }),
      }),
    );
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { badgeId_level: { badgeId: 'pushup_power', level: 3 } },
        create: expect.objectContaining({ holders: 1, activeMembers: 12 }),
      }),
    );
    expect(result.rowsWritten).toBeGreaterThan(BADGE_CATALOGUE.length);
  });
});
