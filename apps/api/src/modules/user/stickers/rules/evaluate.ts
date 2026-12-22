import type {
  AwardIntent,
  CameraSetFact,
  CameraSetHistory,
  DeckDayHistory,
  MatchAttemptHistory,
  MatchSettledHistory,
  StreakHistory,
} from '../types/sticker-award.js';
import { contestHonorAwards, firstScoreAwards, lastMinuteAward } from './contests.js';
import { firstRepAwards, gotEmAwards, settleFirstAwards } from './firsts.js';
import { hiddenCameraAwards, hiddenSettleAwards, perfectWeekAwards } from './hidden.js';
import { limitedCameraAwards, limitedSettleAwards, limitedStreakAwards } from './limited.js';
import { runsAwards } from './runs.js';
import { strengthAwards } from './strength.js';
import type { LimitedMonthTally } from '../types/sticker-award.js';

export function awardsForCameraSet(fact: CameraSetFact, history: CameraSetHistory): AwardIntent[] {
  return [
    ...firstRepAwards(fact, history),
    ...strengthAwards(fact, history),
    ...hiddenCameraAwards(fact, history),
    ...limitedCameraAwards(history),
  ];
}

export function awardsForMatchAttempt(history: MatchAttemptHistory): AwardIntent[] {
  return [...gotEmAwards(history), ...firstScoreAwards(history)];
}

export function awardsForMatchSettled(history: MatchSettledHistory): AwardIntent[] {
  const lastMinute = lastMinuteAward(history);

  return [
    ...settleFirstAwards(history),
    ...contestHonorAwards(history),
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
