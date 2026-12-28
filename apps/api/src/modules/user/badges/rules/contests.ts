import { CONTEST_HONOR_MIN_PEOPLE, SQUAD_UP_MIN_FINISHED } from '../constants/badges.js';
import type { AwardIntent, MatchSettledHistory } from '../types/badge-award.js';
import { alreadyHeld, grantOnce, repeatableIntent } from './held.js';

const CONTEST_HONOR_IDS = [
  'champion',
  'comeback',
  'photo_finish',
  'fastest_set',
  'best_set',
  'biggest_day',
] as const;

/** Honors that mean little in a small group: they need a contest of 4 or more. */
const SIZE_GATED_HONOR_IDS: ReadonlySet<string> = new Set(['champion', 'biggest_day']);

export function contestHonorAwards(history: MatchSettledHistory): AwardIntent[] {
  const awards: AwardIntent[] = [];

  for (const badgeId of CONTEST_HONOR_IDS) {
    if (!history.honorKinds.includes(badgeId)) {
      continue;
    }
    if (SIZE_GATED_HONOR_IDS.has(badgeId) && history.acceptedCount < CONTEST_HONOR_MIN_PEOPLE) {
      continue;
    }

    awards.push(repeatableIntent(badgeId, alreadyHeld(history.held, badgeId)));
  }

  return awards;
}

/** All in: every day of a contest that lasted a week or more, whatever the result. */
export function allInAward(history: MatchSettledHistory): AwardIntent | null {
  return history.playedEveryDay
    ? repeatableIntent('iron_week', alreadyHeld(history.held, 'iron_week'))
    : null;
}

export function lastMinuteAward(history: MatchSettledHistory): AwardIntent | null {
  if (!history.lastMinute) {
    return null;
  }

  return grantOnce(history.held, 'last_minute');
}

/** Squad up: you hosted, and at least five people were on the board when it ended. */
export function squadUpAward(history: MatchSettledHistory): AwardIntent | null {
  const hosted = history.viewerUserId === history.hostUserId;
  if (!hosted || history.acceptedCount < SQUAD_UP_MIN_FINISHED) {
    return null;
  }

  return grantOnce(history.held, 'squad_up');
}
