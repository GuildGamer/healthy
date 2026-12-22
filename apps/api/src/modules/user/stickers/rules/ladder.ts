import {
  STICKER_LADDER_BRONZE,
  STICKER_LADDER_GOLD,
} from '../constants/stickers.js';
import type { AwardIntent, HeldById } from '../types/sticker-award.js';
import { heldLevel } from './held.js';

/**
 * Every level the amount newly crosses. A first-ever 100 grants bronze,
 * silver and gold together; the announcement still plays once, at gold.
 */
export function crossedLadderLevels(
  thresholds: readonly [number, number, number],
  amount: number,
  currentLevel: number,
): number[] {
  const crossed: number[] = [];

  for (let index = 0; index < thresholds.length; index += 1) {
    const threshold = thresholds[index];
    const level = index + STICKER_LADDER_BRONZE;
    if (threshold !== undefined && amount >= threshold && currentLevel < level) {
      crossed.push(level);
    }
  }

  return crossed;
}

export function ladderIntent(
  stickerId: string,
  thresholds: readonly [number, number, number],
  amount: number,
  held: HeldById,
): AwardIntent | null {
  const currentLevel = heldLevel(held, stickerId);
  if (currentLevel >= STICKER_LADDER_GOLD) {
    return null;
  }

  const eventLevels = crossedLadderLevels(thresholds, amount, currentLevel);
  if (eventLevels.length === 0) {
    return null;
  }

  const persistLevel = eventLevels[eventLevels.length - 1] ?? currentLevel;

  return {
    stickerId,
    persistLevel,
    eventLevels,
    announceLevel: persistLevel,
    incrementCount: false,
  };
}
