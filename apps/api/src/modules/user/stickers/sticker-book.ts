import {
  STICKER_CATALOGUE,
  STICKER_LAUNCH_COUNT,
  isLaunchSticker,
  type StickerBookSlot,
  type StickerDefinition,
  type StickerRarity,
  type StickersBookOutput,
} from '@product/contract';
import { rarityFromStat, type StickerStatRow } from './rarity-from-stat.js';
import { progressFor, type BookFacts } from './sticker-progress.js';

export type BookAward = {
  stickerId: string;
  level: number;
  count: number;
  firstEarnedAt: Date;
  lastEarnedAt: Date;
};

export function buildStickerBook(input: {
  awards: readonly BookAward[];
  stats: ReadonlyMap<string, StickerStatRow>;
  facts: BookFacts;
  currentMonth: string;
}): StickersBookOutput {
  const held = new Map(input.awards.map((award) => [award.stickerId, award]));
  const slots: StickerBookSlot[] = [];

  for (const sticker of STICKER_CATALOGUE) {
    if (!includeInBook(sticker, input.currentMonth)) {
      continue;
    }

    slots.push(slotFor(sticker, held.get(sticker.id), input.facts));
  }

  const launchHeld = input.awards.filter((award) => {
    const sticker = STICKER_CATALOGUE.find((entry) => entry.id === award.stickerId);
    return sticker !== undefined && isLaunchSticker(sticker);
  });

  return {
    earnedCount: launchHeld.length,
    totalCount: STICKER_LAUNCH_COUNT,
    rarestHeld: rarestHeld(input.awards, input.stats),
    slots,
  };
}

function includeInBook(
  sticker: StickerDefinition,
  currentMonth: string,
): boolean {
  if (sticker.kind !== 'limited' || !sticker.month) {
    return true;
  }

  return sticker.month <= currentMonth;
}

function slotFor(
  sticker: StickerDefinition,
  award: BookAward | undefined,
  facts: BookFacts,
): StickerBookSlot {
  if (sticker.hidden && !award) {
    return { hidden: true, shape: sticker.shape };
  }

  const level = award?.level ?? 0;
  return {
    hidden: false,
    sticker,
    level: clampLevel(level),
    count: award?.count ?? 0,
    progress: progressFor(sticker, facts, level),
    earnedAt: award?.firstEarnedAt.toISOString() ?? null,
  };
}

function rarestHeld(
  awards: readonly BookAward[],
  stats: ReadonlyMap<string, StickerStatRow>,
): StickersBookOutput['rarestHeld'] {
  if (awards.length === 0) {
    return null;
  }

  let chosen: { award: BookAward; rarity: StickerRarity | null; name: string } | null = null;

  for (const award of awards) {
    const sticker = STICKER_CATALOGUE.find((entry) => entry.id === award.stickerId);
    if (!sticker) {
      continue;
    }

    const rarity = rarityFromStat(stats.get(statKey(award.stickerId, award.level)) ?? null);
    if (!chosen || isRarer(rarity, award, chosen)) {
      chosen = { award, rarity, name: sticker.name };
    }
  }

  if (!chosen) {
    return null;
  }

  return {
    stickerId: chosen.award.stickerId,
    name: chosen.name,
    rarity: chosen.rarity,
  };
}

function isRarer(
  rarity: StickerRarity | null,
  award: BookAward,
  current: { award: BookAward; rarity: StickerRarity | null },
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

export function statKey(stickerId: string, level: number): string {
  return `${stickerId}:${level}`;
}

function clampLevel(level: number): 0 | 1 | 2 | 3 {
  if (level === 1 || level === 2 || level === 3) {
    return level;
  }

  return 0;
}
