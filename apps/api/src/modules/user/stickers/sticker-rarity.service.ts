import { Inject, Injectable } from '@nestjs/common';
import { STICKER_CATALOGUE } from '@product/contract';
import type { PrismaClient } from '@product/db';
import { shiftDayKey, dayKeyFor } from '../../../shared/utils/day-key.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import { RARITY_ACTIVE_WINDOW_DAYS, STICKER_ONCE_LEVEL } from './constants/stickers.js';

export type StickerRaritySnapshot = {
  activeMembers: number;
  rowsWritten: number;
};

/**
 * Daily holders-per-sticker snapshot. The book hides the percentage until
 * 1,000 members have played in the last 30 days; the job still writes the
 * counts so that day does not start from zero.
 */
@Injectable()
export class StickerRarityService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {}

  async recompute(now: Date = new Date()): Promise<StickerRaritySnapshot> {
    const windowStartKey = shiftDayKey(dayKeyFor('UTC', now), -RARITY_ACTIVE_WINDOW_DAYS);
    const activeMembers = await this.prisma.userProfile.count({
      where: { lastActiveDayKey: { gte: windowStartKey } },
    });

    const awards = await this.prisma.stickerAward.findMany({
      select: { stickerId: true, level: true },
    });

    const holdersByKey = new Map<string, number>();
    for (const award of awards) {
      const levels = snapshotLevels(award.stickerId, award.level);
      for (const level of levels) {
        const key = `${award.stickerId}:${level}`;
        holdersByKey.set(key, (holdersByKey.get(key) ?? 0) + 1);
      }
    }

    let rowsWritten = 0;
    for (const sticker of STICKER_CATALOGUE) {
      const levels = sticker.kind === 'ladder' ? [1, 2, 3] : [STICKER_ONCE_LEVEL];
      for (const level of levels) {
        const holders = holdersByKey.get(`${sticker.id}:${level}`) ?? 0;
        await this.prisma.stickerStat.upsert({
          where: { stickerId_level: { stickerId: sticker.id, level } },
          create: {
            stickerId: sticker.id,
            level,
            holders,
            activeMembers,
            computedAt: now,
          },
          update: {
            holders,
            activeMembers,
            computedAt: now,
          },
        });
        rowsWritten += 1;
      }
    }

    return { activeMembers, rowsWritten };
  }
}

/** A gold holder also holds bronze and silver, so rarity is "holds at least this level". */
function snapshotLevels(stickerId: string, heldLevel: number): number[] {
  const sticker = STICKER_CATALOGUE.find((row) => row.id === stickerId);
  if (!sticker) {
    return [];
  }

  if (sticker.kind !== 'ladder') {
    return [STICKER_ONCE_LEVEL];
  }

  const levels: number[] = [];
  for (let level = 1; level <= heldLevel; level += 1) {
    levels.push(level);
  }
  return levels;
}
