import type { DeckCardKind } from '@/components/deck';

/** Everything the day's share card may say. Counts only, by construction. */
export type DayShareContent = {
  weekday: string;
  dateLabel: string;
  completedCount: number;
  totalCount: number;
  pointsToday: number;
  streakWeeks: number;
  /** The activities of the cards finished today, for the fan (up to four). */
  kinds?: DeckCardKind[];
};
