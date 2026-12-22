import { STICKER_CATALOGUE } from '@product/contract';
import { describe, expect, it, vi } from 'vitest';
import { StickerRarityService } from './sticker-rarity.service.js';

describe('StickerRarityService.recompute', () => {
  it('writes holders over active members and counts a gold holder at every ladder level', async () => {
    const upsert = vi.fn(async () => ({}));
    const prisma = {
      userProfile: { count: vi.fn(async () => 12) },
      stickerAward: {
        findMany: vi.fn(async () => [{ stickerId: 'pushup_power', level: 3 }]),
      },
      stickerStat: { upsert },
    };

    const result = await new StickerRarityService(prisma as never).recompute(
      new Date('2026-12-22T03:00:00.000Z'),
    );

    expect(result.activeMembers).toBe(12);
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { stickerId_level: { stickerId: 'pushup_power', level: 1 } },
        create: expect.objectContaining({ holders: 1, activeMembers: 12 }),
      }),
    );
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { stickerId_level: { stickerId: 'pushup_power', level: 3 } },
        create: expect.objectContaining({ holders: 1, activeMembers: 12 }),
      }),
    );
    expect(result.rowsWritten).toBeGreaterThan(STICKER_CATALOGUE.length);
  });
});
