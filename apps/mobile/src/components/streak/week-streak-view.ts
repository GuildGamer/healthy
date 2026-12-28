import type { WeekStreak } from '@product/contract';
import { weeksLabel } from './streak-copy';

/** The right-hand side of the tally: this week's days. The flame carries the weeks. */
export function weekDaysLabel(streak: WeekStreak | undefined): string | null {
  if (!streak) {
    return null;
  }

  const days = Math.min(streak.activeDayKeys.length, streak.targetDays);
  return `${days} of ${streak.targetDays} days`;
}

export function isWeekMet(streak: WeekStreak | undefined): boolean {
  return streak !== undefined && streak.activeDayKeys.length >= streak.targetDays;
}

/** "One more day makes it 6 weeks." under the week on You. */
export function weekStreakLine(streak: WeekStreak): string {
  const needed = streak.targetDays - streak.activeDayKeys.length;
  if (needed <= 0) {
    return `That’s your week. ${weeksLabel(streak.weeks)} and counting.`;
  }

  const days = needed === 1 ? 'One more day' : `${needed} more days`;
  const verb = needed === 1 ? 'makes' : 'make';
  return `${days} ${verb} it ${weeksLabel(streak.weeks + 1)}.`;
}
