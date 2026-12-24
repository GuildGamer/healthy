import { Inject, Injectable } from '@nestjs/common';
import { BADGE_CATALOGUE } from '@product/contract';
import type { PrismaClient } from '@product/db';
import { shiftDayKey, dayKeyFor } from '../../../shared/utils/day-key.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import { RARITY_ACTIVE_WINDOW_DAYS, BADGE_ONCE_LEVEL } from './constants/badges.js';

export type BadgeRaritySnapshot = {
  activeMembers: number;
  rowsWritten: number;
};

/**
 * Daily holders-per-badge snapshot. The book hides the percentage until
 * 1,000 members have played in the last 30 days; the job still writes the
 * counts so that day does not start from zero.
 */
@Injectable()
export class BadgeRarityService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {}

  async recompute(now: Date = new Date()): Promise<BadgeRaritySnapshot> {
    const windowStartKey = shiftDayKey(dayKeyFor('UTC', now), -RARITY_ACTIVE_WINDOW_DAYS);
    const activeMembers = await this.prisma.userProfile.count({
      where: { lastActiveDayKey: { gte: windowStartKey } },
    });

    const awards = await this.prisma.badgeAward.findMany({
      select: { badgeId: true, level: true },
    });

    const holdersByKey = new Map<string, number>();
    for (const award of awards) {
      const levels = snapshotLevels(award.badgeId, award.level);
      for (const level of levels) {
        const key = `${award.badgeId}:${level}`;
        holdersByKey.set(key, (holdersByKey.get(key) ?? 0) + 1);
      }
    }

    let rowsWritten = 0;
    for (const badge of BADGE_CATALOGUE) {
      const levels = badge.kind === 'ladder' ? [1, 2, 3] : [BADGE_ONCE_LEVEL];
      for (const level of levels) {
        const holders = holdersByKey.get(`${badge.id}:${level}`) ?? 0;
        await this.prisma.badgeStat.upsert({
          where: { badgeId_level: { badgeId: badge.id, level } },
          create: {
            badgeId: badge.id,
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
function snapshotLevels(badgeId: string, heldLevel: number): number[] {
  const badge = BADGE_CATALOGUE.find((row) => row.id === badgeId);
  if (!badge) {
    return [];
  }

  if (badge.kind !== 'ladder') {
    return [BADGE_ONCE_LEVEL];
  }

  const levels: number[] = [];
  for (let level = 1; level <= heldLevel; level += 1) {
    levels.push(level);
  }
  return levels;
}
