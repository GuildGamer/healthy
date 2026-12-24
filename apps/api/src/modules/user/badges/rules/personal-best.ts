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
