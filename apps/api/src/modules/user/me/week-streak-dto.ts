import type { WeekStreak } from '@product/contract';
import {
  RECOVERIES_PER_MONTH,
  WEEK_STREAK_TARGET_DAYS,
} from '../../../shared/constants/week-streak.js';
import type { WeekStreakStatus } from '../../../shared/types/week-streak.js';

export function toWeekStreakDto(status: WeekStreakStatus): WeekStreak {
  return {
    weeks: status.weeks,
    bestWeeks: status.bestWeeks,
    targetDays: WEEK_STREAK_TARGET_DAYS,
    activeDayKeys: status.activeDayKeys,
    recoveriesLeft: status.recoveriesLeft,
    recoveriesPerMonth: RECOVERIES_PER_MONTH,
    recovery: recoveryDto(status),
    endedLastWeek: status.endedLastWeek,
  };
}

function recoveryDto(status: WeekStreakStatus): WeekStreak['recovery'] {
  if (status.offer) {
    return {
      state: 'offered',
      weekKey: status.offer.weekKey,
      activeDayKeys: status.lastWeekActiveDayKeys,
      days: status.offer.missingDays,
      usedDayKey: null,
    };
  }

  if (status.recovered) {
    return {
      state: 'used',
      weekKey: status.recovered.weekKey,
      activeDayKeys: status.lastWeekActiveDayKeys,
      days: status.recovered.days,
      usedDayKey: status.recovered.usedDayKey,
    };
  }

  return null;
}
