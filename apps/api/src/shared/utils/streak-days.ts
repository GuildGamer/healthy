import type { StoredStreak, StreakState, StreakStatus } from '../types/streak.js';
import { previousDayKey } from './day-key.js';

/**
 * Day keys are `YYYY-MM-DD`, so string order is calendar order. A key later
 * than today only happens after a move to a zone behind the old one; that day
 * was already counted, so it is treated as today rather than as a break.
 */
function isOnOrAfter(dayKey: string, otherDayKey: string): boolean {
  return dayKey >= otherDayKey;
}

/** The streak after counting activity today. Calling it twice in a day changes nothing. */
export function advancedStreakDays(streak: StoredStreak): number {
  const { storedStreakDays, lastActiveDayKey, todayKey } = streak;
  if (!lastActiveDayKey) {
    return 1;
  }

  if (isOnOrAfter(lastActiveDayKey, todayKey)) {
    return Math.max(storedStreakDays, 1);
  }

  return lastActiveDayKey === previousDayKey(todayKey) ? storedStreakDays + 1 : 1;
}

/** Whichever of the two days is later, so a zone change never rewinds the record. */
export function laterDayKey(lastActiveDayKey: string | null, todayKey: string): string {
  if (!lastActiveDayKey) {
    return todayKey;
  }

  return isOnOrAfter(lastActiveDayKey, todayKey) ? lastActiveDayKey : todayKey;
}

export function streakStateFor(streak: StoredStreak): StreakState {
  const { storedStreakDays, lastActiveDayKey, todayKey } = streak;
  if (storedStreakDays === 0 || !lastActiveDayKey) {
    return 'none';
  }

  if (isOnOrAfter(lastActiveDayKey, todayKey)) {
    return 'safe';
  }

  return lastActiveDayKey === previousDayKey(todayKey) ? 'at_risk' : 'broken';
}

/**
 * The stored count only moves on activity, so a user who stops would keep
 * seeing a streak they already broke. It expires on read instead of in a
 * nightly job. A run whose last day was the day before yesterday broke
 * yesterday, which Today mentions once.
 */
export function streakStatusFor(streak: StoredStreak): StreakStatus {
  const state = streakStateFor(streak);
  if (state === 'safe' || state === 'at_risk') {
    return { currentStreakDays: streak.storedStreakDays, streakLapsedYesterday: false };
  }

  if (state === 'none' || !streak.lastActiveDayKey) {
    return { currentStreakDays: 0, streakLapsedYesterday: false };
  }

  const dayBeforeYesterday = previousDayKey(previousDayKey(streak.todayKey));
  return {
    currentStreakDays: 0,
    streakLapsedYesterday: streak.lastActiveDayKey === dayBeforeYesterday,
  };
}
