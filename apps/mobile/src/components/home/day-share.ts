import type { ActivityCardContent } from '@/components/challenges/activity-cards';
import { DAY_CARD_COPY } from './constants/today-copy';
import type { DayShareContent } from './types/day-share';

/** More would stop reading as "the day's cards". */
const MAX_DAY_CARDS = 4;

/**
 * What the ticket, stickers and front page say about a finished day. A run is
 * the brag; before there is one, the day's own count stands in. Counts only: no
 * challenge name, condition or reading ever leaves the phone.
 */
export function dayCardContent(content: DayShareContent): ActivityCardContent {
  const { completedCount, totalCount, streakWeeks, weekday, kinds = [] } = content;
  const hasRun = streakWeeks > 1;
  const what = hasRun ? DAY_CARD_COPY.weeksRunning : DAY_CARD_COPY.doneToday;
  const dare = totalCount > 2 ? DAY_CARD_COPY.nothingLeft : DAY_CARD_COPY.dayCleared;

  return {
    moment: 'day',
    value: String(hasRun ? streakWeeks : completedCount),
    what,
    whatShort: what,
    isWord: false,
    oldBest: null,
    headline: [`${what}.`, hasRun ? dare : DAY_CARD_COPY.thatsTheDay],
    foot: hasRun
      ? DAY_CARD_COPY.tally(completedCount, totalCount, weekday)
      : DAY_CARD_COPY.thatsTheDay,
    burst: DAY_CARD_COPY.burst,
    ...(kinds.length > 0 ? { dayCards: kinds.slice(0, MAX_DAY_CARDS) } : {}),
  };
}
