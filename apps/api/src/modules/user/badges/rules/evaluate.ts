import type {
  AwardIntent,
  CameraSetFact,
  CameraSetHistory,
  DeckDayHistory,
  MatchSettledHistory,
  StreakHistory,
} from '../types/badge-award.js';
import { allInAward, contestHonorAwards, lastMinuteAward, squadUpAward } from './contests.js';
import { hiddenCameraAwards, hiddenSettleAwards, perfectWeekAwards } from './hidden.js';
import { limitedCameraAwards, limitedSettleAwards, limitedStreakAwards } from './limited.js';
import { rivalAwards } from './rival.js';
import { runsAwards } from './runs.js';
import { strengthAwards } from './strength.js';
import type { LimitedMonthTally } from '../types/badge-award.js';

export function awardsForCameraSet(fact: CameraSetFact, history: CameraSetHistory): AwardIntent[] {
  return [
    ...strengthAwards(fact, history),
    ...rivalAwards(history),
    ...hiddenCameraAwards(fact, history),
    ...limitedCameraAwards(history),
  ];
}

export function awardsForMatchSettled(history: MatchSettledHistory): AwardIntent[] {
  const lastMinute = lastMinuteAward(history);
  const squadUp = squadUpAward(history);
  const allIn = allInAward(history);

  return [
    ...contestHonorAwards(history),
    ...(allIn ? [allIn] : []),
    ...(squadUp ? [squadUp] : []),
    ...hiddenSettleAwards(history),
    ...(lastMinute ? [lastMinute] : []),
    ...limitedSettleAwards(history),
  ];
}

export function awardsForStreak(history: StreakHistory, month: LimitedMonthTally): AwardIntent[] {
  return [...runsAwards(history), ...limitedStreakAwards(history, month)];
}

export function awardsForDeckDay(history: DeckDayHistory): AwardIntent[] {
  return perfectWeekAwards(history);
}
