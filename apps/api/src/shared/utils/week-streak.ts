import { RECOVERIES_PER_MONTH, WEEK_STREAK_TARGET_DAYS } from '../constants/week-streak.js';
import type {
  RecoveryOffer,
  StoredWeekStreak,
  WeekRun,
  WeekStreakFacts,
  WeekStreakStatus,
} from '../types/week-streak.js';
import { shiftDayKey } from './day-key.js';

const DAYS_PER_WEEK = 7;

/** Monday of the week `dayKey` falls in. Day keys are already local, so no zone applies. */
export function weekKeyOf(dayKey: string): string {
  const weekday = new Date(`${dayKey}T00:00:00.000Z`).getUTCDay();
  return shiftDayKey(dayKey, -((weekday + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK));
}

export function previousWeekKey(weekKey: string): string {
  return shiftDayKey(weekKey, -DAYS_PER_WEEK);
}

/** Sunday of the week that starts on `weekKey`. */
export function weekEndKey(weekKey: string): string {
  return shiftDayKey(weekKey, DAYS_PER_WEEK - 1);
}

export function recoveriesLeftIn(
  recoveries: WeekStreakFacts['recoveries'],
  dayKey: string,
): number {
  const month = dayKey.slice(0, 7);
  const used = recoveries.filter((row) => row.usedDayKey.slice(0, 7) === month).length;
  return Math.max(0, RECOVERIES_PER_MONTH - used);
}

/**
 * The run rebuilt from every day moved. A week with enough active days adds
 * one. A week filled with recoveries keeps the run going without adding to it,
 * so the length is always real weeks.
 */
export function weekRunFrom(facts: WeekStreakFacts): WeekRun {
  const activeByWeek = daysByWeek(facts.activeDayKeys);
  const recoveredByWeek = countBy(facts.recoveries.map((row) => row.weekKey));
  const heldWeeks = [...new Set([...activeByWeek.keys(), ...recoveredByWeek.keys()])]
    .filter(
      (week) =>
        (activeByWeek.get(week)?.size ?? 0) + (recoveredByWeek.get(week) ?? 0) >=
        WEEK_STREAK_TARGET_DAYS,
    )
    .sort();

  let weeks = 0;
  let bestWeeks = 0;
  let lastWeekKey: string | null = null;
  for (const week of heldWeeks) {
    const continues = lastWeekKey !== null && lastWeekKey === previousWeekKey(week);
    const isReal = (activeByWeek.get(week)?.size ?? 0) >= WEEK_STREAK_TARGET_DAYS;
    weeks = (continues ? weeks : 0) + (isReal ? 1 : 0);
    bestWeeks = Math.max(bestWeeks, weeks);
    lastWeekKey = week;
  }

  return { weeks, bestWeeks, lastWeekKey };
}

/**
 * Recoveries that would fill the week before `dayKey`'s, or null. The week
 * needs a run to save, at least one real day, and enough recoveries left in
 * the month `dayKey` falls in.
 */
export function recoveryOfferOn(input: {
  dayKey: string;
  run: Pick<WeekRun, 'weeks' | 'lastWeekKey'>;
  activeDayKeys: readonly string[];
  recoveries: WeekStreakFacts['recoveries'];
}): RecoveryOffer | null {
  const shortWeek = previousWeekKey(weekKeyOf(input.dayKey));
  const runReachedWeekBefore = input.run.lastWeekKey === previousWeekKey(shortWeek);
  if (!runReachedWeekBefore || input.run.weeks === 0) {
    return null;
  }

  const activeDays = daysInWeek(input.activeDayKeys, shortWeek).length;
  const missingDays = WEEK_STREAK_TARGET_DAYS - activeDays;
  if (activeDays === 0 || missingDays <= 0) {
    return null;
  }

  return recoveriesLeftIn(input.recoveries, input.dayKey) >= missingDays
    ? { weekKey: shortWeek, missingDays }
    : null;
}

/** Where the run stands today. It expires on read, so no nightly job is needed. */
export function weekStreakStatus(streak: StoredWeekStreak): WeekStreakStatus {
  const { run, todayKey, recentActiveDayKeys, recentRecoveries } = streak;
  const weekKey = weekKeyOf(todayKey);
  const lastWeek = previousWeekKey(weekKey);
  // A later week than this one only happens after moving to a zone behind the
  // old one; that week was already counted.
  const isAlive = run.lastWeekKey !== null && run.lastWeekKey >= lastWeek;
  const offer = isAlive
    ? null
    : recoveryOfferOn({
        dayKey: todayKey,
        run,
        activeDayKeys: recentActiveDayKeys,
        recoveries: recentRecoveries,
      });
  const usedForLastWeek = recentRecoveries.filter((row) => row.weekKey === lastWeek);
  const lastUsed = usedForLastWeek[usedForLastWeek.length - 1];

  return {
    weeks: isAlive || offer ? run.weeks : 0,
    bestWeeks: Math.max(run.bestWeeks, run.weeks),
    weekKey,
    activeDayKeys: daysInWeek(recentActiveDayKeys, weekKey),
    recoveriesLeft: recoveriesLeftIn(recentRecoveries, todayKey),
    offer,
    recovered: lastUsed
      ? { weekKey: lastWeek, days: usedForLastWeek.length, usedDayKey: lastUsed.usedDayKey }
      : null,
    lastWeekActiveDayKeys: daysInWeek(recentActiveDayKeys, lastWeek),
    endedLastWeek:
      !isAlive && !offer && run.weeks > 0 && run.lastWeekKey === previousWeekKey(lastWeek),
  };
}

/** Days still to move this week, and days left to do it in, today included. */
export function weekStreakRemaining(
  status: Pick<WeekStreakStatus, 'activeDayKeys' | 'weekKey'>,
  todayKey: string,
): { neededDays: number; daysLeft: number } {
  const neededDays = Math.max(0, WEEK_STREAK_TARGET_DAYS - status.activeDayKeys.length);
  let daysLeft = 0;
  for (let day = todayKey; day <= weekEndKey(status.weekKey); day = shiftDayKey(day, 1)) {
    if (!status.activeDayKeys.includes(day)) {
      daysLeft += 1;
    }
  }

  return { neededDays, daysLeft };
}

function daysInWeek(dayKeys: readonly string[], weekKey: string): string[] {
  const end = weekEndKey(weekKey);
  return [...new Set(dayKeys.filter((day) => day >= weekKey && day <= end))].sort();
}

function daysByWeek(dayKeys: readonly string[]): Map<string, Set<string>> {
  const byWeek = new Map<string, Set<string>>();
  for (const dayKey of dayKeys) {
    const week = weekKeyOf(dayKey);
    byWeek.set(week, (byWeek.get(week) ?? new Set()).add(dayKey));
  }
  return byWeek;
}

function countBy(keys: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const key of keys) {
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}
