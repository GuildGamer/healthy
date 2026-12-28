import { BADGE_CATALOGUE } from '@product/contract';
import type { AwardIntent, CameraSetFact, CameraSetHistory } from '../types/badge-award.js';
import { strengthAmount } from './amount.js';
import { ladderIntent } from './ladder.js';

const STRENGTH_LADDERS = BADGE_CATALOGUE.filter(
  (badge) => badge.group === 'strength' && badge.kind === 'ladder' && badge.levels && badge.metric,
);

export function strengthAwards(fact: CameraSetFact, history: CameraSetHistory): AwardIntent[] {
  const amount = strengthAmount(fact);
  if (amount === null || amount <= 0) {
    return [];
  }

  const awards: AwardIntent[] = [];

  for (const badge of STRENGTH_LADDERS) {
    if (badge.metric !== fact.metric || !badge.levels) {
      continue;
    }

    const intent = ladderIntent(badge.id, badge.levels.thresholds, amount, history.held);
    if (intent) {
      awards.push(intent);
    }
  }

  return awards;
}
