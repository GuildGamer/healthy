import { STICKER_LAUNCH_CATALOGUE } from '@product/contract';
import type { AwardIntent, CameraSetFact, CameraSetHistory } from '../types/sticker-award.js';
import { strengthAmount } from './amount.js';
import { ladderIntent } from './ladder.js';

const STRENGTH_LADDERS = STICKER_LAUNCH_CATALOGUE.filter(
  (sticker) => sticker.group === 'strength' && sticker.kind === 'ladder' && sticker.levels,
);

export function strengthAwards(fact: CameraSetFact, history: CameraSetHistory): AwardIntent[] {
  const amount = strengthAmount(fact);
  if (amount === null || amount <= 0) {
    return [];
  }

  const awards: AwardIntent[] = [];

  for (const sticker of STRENGTH_LADDERS) {
    if (sticker.metric !== fact.metric || !sticker.levels) {
      continue;
    }

    const intent = ladderIntent(sticker.id, sticker.levels.thresholds, amount, history.held);
    if (intent) {
      awards.push(intent);
    }
  }

  return awards;
}
