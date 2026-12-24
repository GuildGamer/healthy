import type {
  AwardIntent,
  MatchAttemptHistory,
  MatchSettledHistory,
} from '../types/badge-award.js';
import { alreadyHeld, grantOnce, repeatableIntent } from './held.js';

const CONTEST_HONOR_IDS = [
  'champion',
  'comeback',
  'photo_finish',
  'fastest_set',
  'best_set',
  'biggest_day',
  'first_score',
  'iron_week',
] as const;

export function firstScoreAwards(history: MatchAttemptHistory): AwardIntent[] {
  if (!history.isFirstScore) {
    return [];
  }

  return [repeatableIntent('first_score', alreadyHeld(history.held, 'first_score'))];
}

export function contestHonorAwards(history: MatchSettledHistory): AwardIntent[] {
  const awards: AwardIntent[] = [];

  for (const badgeId of CONTEST_HONOR_IDS) {
    if (!history.honorKinds.includes(badgeId)) {
      continue;
    }

    awards.push(repeatableIntent(badgeId, alreadyHeld(history.held, badgeId)));
  }

  return awards;
}

export function lastMinuteAward(history: MatchSettledHistory): AwardIntent | null {
  if (!history.lastMinute) {
    return null;
  }

  return grantOnce(history.held, 'last_minute');
}
