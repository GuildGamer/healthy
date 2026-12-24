import {
  BADGE_CATALOGUE,
  BADGE_LAUNCH_COUNT,
  badgeDefinitionById,
  isLaunchBadge,
  type BadgeBookSlot,
  type BadgeDefinition,
  type BadgeRarity,
  type BadgesBookOutput,
} from '@product/contract';
import { rarityFromStat, type BadgeStatRow } from './rarity-from-stat.js';
import { progressFor, type BookFacts } from './badge-progress.js';

export type BookAward = {
  badgeId: string;
  level: number;
  count: number;
  firstEarnedAt: Date;
  lastEarnedAt: Date;
};

export function buildBadgeBook(input: {
  awards: readonly BookAward[];
  stats: ReadonlyMap<string, BadgeStatRow>;
  facts: BookFacts;
  currentMonth: string;
  pinnedBadgeId?: string | null;
}): BadgesBookOutput {
  const held = new Map(input.awards.map((award) => [award.badgeId, award]));
  const slots: BadgeBookSlot[] = [];

  for (const badge of BADGE_CATALOGUE) {
    if (!includeInBook(badge, input.currentMonth)) {
      continue;
    }

    slots.push(slotFor(badge, held.get(badge.id), input.facts));
  }

  const launchHeld = input.awards.filter((award) => {
    const badge = BADGE_CATALOGUE.find((entry) => entry.id === award.badgeId);
    return badge !== undefined && isLaunchBadge(badge);
  });

  const pinned = input.pinnedBadgeId ?? null;
  const pinnedHeld = pinned !== null && held.has(pinned) && badgeDefinitionById(pinned) !== undefined;

  return {
    earnedCount: launchHeld.length,
    totalCount: BADGE_LAUNCH_COUNT,
    rarestHeld: rarestHeld(input.awards, input.stats),
    slots,
    pinnedBadgeId: pinnedHeld ? pinned : null,
  };
}

function includeInBook(
  badge: BadgeDefinition,
  currentMonth: string,
): boolean {
  if (badge.kind !== 'limited' || !badge.month) {
    return true;
  }

  return badge.month <= currentMonth;
}

function slotFor(
  badge: BadgeDefinition,
  award: BookAward | undefined,
  facts: BookFacts,
): BadgeBookSlot {
  if (badge.hidden && !award) {
    return { hidden: true, shape: badge.shape };
  }

  const level = award?.level ?? 0;
  return {
    hidden: false,
    badge,
    level: clampLevel(level),
    count: award?.count ?? 0,
    progress: progressFor(badge, facts, level),
    earnedAt: award?.firstEarnedAt.toISOString() ?? null,
  };
}

function rarestHeld(
  awards: readonly BookAward[],
  stats: ReadonlyMap<string, BadgeStatRow>,
): BadgesBookOutput['rarestHeld'] {
  if (awards.length === 0) {
    return null;
  }

  let chosen: { award: BookAward; rarity: BadgeRarity | null; name: string } | null = null;

  for (const award of awards) {
    const badge = BADGE_CATALOGUE.find((entry) => entry.id === award.badgeId);
    if (!badge) {
      continue;
    }

    const rarity = rarityFromStat(stats.get(statKey(award.badgeId, award.level)) ?? null);
    if (!chosen || isRarer(rarity, award, chosen)) {
      chosen = { award, rarity, name: badge.name };
    }
  }

  if (!chosen) {
    return null;
  }

  return {
    badgeId: chosen.award.badgeId,
    name: chosen.name,
    rarity: chosen.rarity,
  };
}

function isRarer(
  rarity: BadgeRarity | null,
  award: BookAward,
  current: { award: BookAward; rarity: BadgeRarity | null },
): boolean {
  if (rarity && current.rarity) {
    if (rarity.share !== current.rarity.share) {
      return rarity.share < current.rarity.share;
    }
  } else if (rarity && !current.rarity) {
    return true;
  } else if (!rarity && current.rarity) {
    return false;
  }

  if (award.level !== current.award.level) {
    return award.level > current.award.level;
  }

  return award.lastEarnedAt.getTime() > current.award.lastEarnedAt.getTime();
}

export function statKey(badgeId: string, level: number): string {
  return `${badgeId}:${level}`;
}

function clampLevel(level: number): 0 | 1 | 2 | 3 {
  if (level === 1 || level === 2 || level === 3) {
    return level;
  }

  return 0;
}
