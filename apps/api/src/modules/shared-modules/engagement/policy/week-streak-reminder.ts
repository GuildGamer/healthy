import type { WeekStreakStatus } from '../../../../shared/types/week-streak.js';
import { weekEndKey, weekStreakRemaining } from '../../../../shared/utils/week-streak.js';
import {
  lastChanceCopy,
  recoveryLastDayCopy,
  recoveryOfferCopy,
  type PushCopy,
} from '../constants/week-streak-copy.js';

/** Monday's offer goes out first thing; a last chance goes out after lunch. */
export const RECOVERY_OFFER_MINUTE = 8 * 60;
export const LAST_CHANCE_MINUTE = 14 * 60;

/** From here a last chance would ask for the whole week in one go. */
const MAX_LAST_CHANCE_DAYS = 2;

export type WeekStreakReminder = PushCopy & {
  /** Unique within the week, so each is sent once. */
  key: string;
  destination: 'today' | 'streak_recovery';
};

/** The streak reminder for this slot today, or null. At most one a day. */
export function weekStreakReminderFor(
  status: WeekStreakStatus,
  todayKey: string,
  minute: number,
): WeekStreakReminder | null {
  if (status.weeks === 0) {
    return null;
  }

  if (status.offer) {
    if (minute === RECOVERY_OFFER_MINUTE && todayKey === status.weekKey) {
      return {
        ...recoveryOfferCopy(status.weeks),
        key: `${status.weekKey}:offer`,
        destination: 'streak_recovery',
      };
    }

    if (minute === LAST_CHANCE_MINUTE && todayKey === weekEndKey(status.weekKey)) {
      return {
        ...recoveryLastDayCopy(status.weeks),
        key: `${status.weekKey}:offer_last_day`,
        destination: 'streak_recovery',
      };
    }

    return null;
  }

  const { neededDays, daysLeft } = weekStreakRemaining(status, todayKey);
  const isLastChance =
    neededDays > 0 && neededDays === daysLeft && neededDays <= MAX_LAST_CHANCE_DAYS;
  if (minute !== LAST_CHANCE_MINUTE || !isLastChance || status.activeDayKeys.includes(todayKey)) {
    return null;
  }

  return {
    ...lastChanceCopy(status.weeks, neededDays),
    key: `${status.weekKey}:last_chance_${neededDays}`,
    destination: 'today',
  };
}
