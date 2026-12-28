import { darkDeckCards } from '@product/brand';
import type { DeckCardKind } from '@/components/deck';
import type { DayShareContent } from './types/day-share';

/** Route params for `/share/day` — all strings, as a URL carries them. */
export function dayShareParams(content: DayShareContent): Record<string, string> {
  return {
    weekday: content.weekday,
    dateLabel: content.dateLabel,
    completedCount: String(content.completedCount),
    totalCount: String(content.totalCount),
    pointsToday: String(content.pointsToday),
    streakWeeks: String(content.streakWeeks),
    ...(content.kinds && content.kinds.length > 0 ? { kinds: content.kinds.join(',') } : {}),
  };
}

/** Reads day share content back from the route, or null when a link is incomplete. */
export function parseDayShareContent(
  params: Partial<Record<keyof DayShareContent, string>>,
): DayShareContent | null {
  const { weekday, dateLabel, completedCount, totalCount, pointsToday, streakWeeks } = params;
  if (!weekday || !dateLabel || !completedCount || !totalCount || !pointsToday || !streakWeeks) {
    return null;
  }

  const completed = Number(completedCount);
  const total = Number(totalCount);
  const points = Number(pointsToday);
  const streak = Number(streakWeeks);
  if (
    !Number.isFinite(completed) ||
    !Number.isFinite(total) ||
    !Number.isFinite(points) ||
    !Number.isFinite(streak)
  ) {
    return null;
  }

  return {
    weekday,
    dateLabel,
    completedCount: completed,
    totalCount: total,
    pointsToday: points,
    streakWeeks: streak,
    ...(params.kinds ? { kinds: parseKinds(params.kinds) } : {}),
  };
}

/** Only kinds the deck knows; anything else in a link is dropped. */
function parseKinds(raw: string): DeckCardKind[] {
  return raw
    .split(',')
    .filter((kind): kind is DeckCardKind => kind in darkDeckCards.tones)
    .slice(0, 4);
}
