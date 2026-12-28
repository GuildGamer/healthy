import type { StreakAdvance } from '../streak/index.js';
import type { StreakFact } from './types/badge-award.js';

/** What the run badges look at, once an activity has moved the streak. */
export function streakFact(userId: string, advance: StreakAdvance, occurredAt: Date): StreakFact {
  return {
    kind: 'streak',
    sourceId: `${userId}:${advance.dayKey}`,
    currentStreakDays: advance.currentStreakDays,
    currentStreakWeeks: advance.currentStreakWeeks,
    activeDayCount: advance.activeDayCount,
    occurredAt,
  };
}
