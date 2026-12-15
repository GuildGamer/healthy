import type { StoredStreak } from '../../../../shared/types/streak.js';
import { streakStateFor, streakStatusFor } from '../../../../shared/utils/streak-days.js';
import type { ReminderStreak } from './types.js';

/**
 * A run of two or more that is safe today must have counted yesterday too;
 * a run of one was restarted today, so yesterday had nothing.
 */
export function reminderStreakFor(stored: StoredStreak): ReminderStreak {
  const state = streakStateFor(stored);
  const { currentStreakDays } = streakStatusFor(stored);

  return {
    streakDays: currentStreakDays,
    streakAtRisk: state === 'at_risk',
    wasActiveYesterday:
      state === 'at_risk' || (state === 'safe' && currentStreakDays >= 2),
  };
}
