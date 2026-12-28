import { badgeDefinitionById } from '@product/contract';
import type { AwardIntent, CameraSetHistory } from '../types/badge-award.js';
import { ladderIntent } from './ladder.js';

/** Toughest rival: how many days any of your own bests fell. */
export function rivalAwards(history: CameraSetHistory): AwardIntent[] {
  const levels = badgeDefinitionById('toughest_rival')?.levels;
  if (!levels) {
    return [];
  }

  const intent = ladderIntent(
    'toughest_rival',
    levels.thresholds,
    history.personalBestDayCount,
    history.held,
  );
  return intent ? [intent] : [];
}
