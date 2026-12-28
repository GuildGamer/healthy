import { strengthAmount } from './amount.js';

/** A logged set, as much of it as a personal best needs. */
export interface PersonalBestRow {
  metric: string;
  source: string;
  count: number | null;
  durationSeconds: number | null;
  distanceMeters: number | null;
  endedAt: Date | null;
  createdAt: Date;
}

/**
 * Days on which at least one activity's best fell. One a day at most, however
 * many bests fell. The first day of an activity has nothing to beat, so it
 * never counts.
 */
export function personalBestDayKeys(
  rows: readonly PersonalBestRow[],
  dayKeyOf: (at: Date) => string,
): Set<string> {
  const bestByDay = new Map<string, Map<string, number>>();
  for (const row of rows) {
    const amount = strengthAmount({
      metric: row.metric,
      source: row.source,
      count: row.count ?? 0,
      durationSeconds: row.durationSeconds ?? 0,
      distanceMeters: row.distanceMeters ?? 0,
    });
    if (amount === null || amount <= 0) {
      continue;
    }

    const dayKey = dayKeyOf(row.endedAt ?? row.createdAt);
    const byMetric = bestByDay.get(dayKey) ?? new Map<string, number>();
    byMetric.set(row.metric, Math.max(byMetric.get(row.metric) ?? 0, amount));
    bestByDay.set(dayKey, byMetric);
  }

  const bests = new Map<string, number>();
  const days = new Set<string>();
  for (const dayKey of [...bestByDay.keys()].sort()) {
    for (const [metric, amount] of bestByDay.get(dayKey) ?? []) {
      const before = bests.get(metric);
      if (before !== undefined && amount > before) {
        days.add(dayKey);
      }
      bests.set(metric, Math.max(before ?? 0, amount));
    }
  }

  return days;
}

/** The set being asked about may already be saved; it is skipped if it landed this recently. */
export const PERSONAL_BEST_SELF_WINDOW_MS = 15 * 60 * 1000;

/**
 * Whether `amount` beats every earlier camera-counted set of `metric`. The set
 * itself is usually already saved by the time the share card asks, so the one
 * most recent row with exactly this amount, logged in the last 15 minutes, is
 * left out. A first-ever set has no previous best and is not a personal best.
 */
export function personalBestFrom(
  rows: readonly PersonalBestRow[],
  metric: string,
  amount: number,
  now: Date,
): { previousBest: number | null; isPersonalBest: boolean } {
  const amounts = rows
    .filter((row) => row.metric === metric)
    .map((row) => ({
      at: (row.endedAt ?? row.createdAt).getTime(),
      amount: strengthAmount({
        metric: row.metric,
        source: row.source,
        count: row.count ?? 0,
        durationSeconds: row.durationSeconds ?? 0,
        distanceMeters: row.distanceMeters ?? 0,
      }),
    }))
    .filter((row): row is { at: number; amount: number } => row.amount !== null && row.amount > 0)
    .sort((a, b) => b.at - a.at);

  const self = amounts.findIndex(
    (row) => row.amount === amount && now.getTime() - row.at <= PERSONAL_BEST_SELF_WINDOW_MS,
  );
  const earlier = self === -1 ? amounts : amounts.filter((_, index) => index !== self);
  if (earlier.length === 0) {
    return { previousBest: null, isPersonalBest: false };
  }

  const previousBest = Math.max(...earlier.map((row) => row.amount));
  return { previousBest, isPersonalBest: amount > previousBest };
}
