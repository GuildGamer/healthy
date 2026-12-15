import type { DeviceMetric } from '@product/db';
import { sessionAmount } from './period-window.js';

type MeasuredSessionRow = {
  count: number | null;
  durationSeconds: number | null;
};

/** Highest single-session amount across rows, using the same units as progress stats. */
export function maxMeasuredSessionAmount(
  metric: DeviceMetric,
  sessions: readonly MeasuredSessionRow[],
): number | null {
  let best: number | null = null;

  for (const session of sessions) {
    const amount = sessionAmount(metric, session.count, session.durationSeconds);
    if (amount <= 0) {
      continue;
    }
    if (best === null || amount > best) {
      best = amount;
    }
  }

  return best;
}

export function greaterBestSet(left: number | null, right: number | null): number | null {
  if (left === null) {
    return right;
  }
  if (right === null) {
    return left;
  }
  return Math.max(left, right);
}