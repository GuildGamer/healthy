import { dayKeyFor, shiftDayKey } from '../../../shared/utils/day-key.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** All in: the shortest contest that counts, in days. */
const ALL_IN_MIN_DAYS = 7;

/**
 * The calendar days a contest asks for. A contest that starts mid-afternoon
 * also ends mid-afternoon, one calendar day later than its length; that last
 * part day is not asked for.
 */
export function contestDayKeys(startsAt: Date, endsAt: Date, timeZone: string): string[] {
  const length = Math.max(1, Math.round((endsAt.getTime() - startsAt.getTime()) / DAY_MS));
  const first = dayKeyFor(timeZone, startsAt);
  return Array.from({ length }, (_, index) => shiftDayKey(first, index));
}

export function playedEveryDay(
  contestDays: readonly string[],
  playedDays: ReadonlySet<string>,
): boolean {
  return contestDays.length >= ALL_IN_MIN_DAYS && contestDays.every((day) => playedDays.has(day));
}
