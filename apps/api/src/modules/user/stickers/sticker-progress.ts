import type { StickerDefinition, StickerProgress } from '@product/contract';
import { YEAR_ONE_STREAK_DAYS } from './constants/stickers.js';
import { strengthAmount } from './rules/amount.js';
import type { ActivityRow } from './sticker-history.js';
import type { LimitedMonthTally } from './types/sticker-award.js';

export type BookFacts = {
  bestByMetric: ReadonlyMap<string, number>;
  streakDays: number;
  month: LimitedMonthTally;
};

/** Best camera-counted set, or GPS walk, for each activity. */
export function bestByMetricFrom(logs: readonly ActivityRow[]): Map<string, number> {
  const bests = new Map<string, number>();

  for (const row of logs) {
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

    const current = bests.get(row.metric) ?? 0;
    if (amount > current) {
      bests.set(row.metric, amount);
    }
  }

  return bests;
}

export function progressFor(
  sticker: StickerDefinition,
  facts: BookFacts,
  heldLevel: number,
): StickerProgress | null {
  if (sticker.kind === 'ladder' && sticker.levels) {
    const best = bestForLadder(sticker, facts);
    return { best, next: nextThreshold(sticker.levels.thresholds, heldLevel) };
  }

  if (sticker.id === 'year_one') {
    return {
      best: facts.streakDays,
      next: heldLevel > 0 ? null : YEAR_ONE_STREAK_DAYS,
    };
  }

  if (sticker.kind === 'limited') {
    return limitedProgress(sticker.id, facts);
  }

  return null;
}

export function remainingFor(progress: StickerProgress | null): number | null {
  if (!progress || progress.next === null) {
    return null;
  }

  return Math.max(0, progress.next - progress.best);
}

function bestForLadder(sticker: StickerDefinition, facts: BookFacts): number {
  if (sticker.id === 'on_a_run') {
    return facts.streakDays;
  }

  if (!sticker.metric) {
    return 0;
  }

  return facts.bestByMetric.get(sticker.metric) ?? 0;
}

function nextThreshold(
  thresholds: readonly [number, number, number],
  heldLevel: number,
): number | null {
  if (heldLevel >= 3) {
    return null;
  }

  return thresholds[heldLevel] ?? null;
}

function limitedProgress(stickerId: string, facts: BookFacts): StickerProgress | null {
  const target = limitedTarget(stickerId, facts);
  if (!target) {
    return null;
  }

  return { best: target.best, next: target.best >= target.next ? null : target.next };
}

function limitedTarget(
  stickerId: string,
  facts: BookFacts,
): { best: number; next: number } | null {
  const { month, streakDays } = facts;

  switch (stickerId) {
    case 'burpee_october_2026':
    case 'burpee_october_2027':
      return { best: month.burpees, next: 500 };
    case 'no_skip_november_2026':
    case 'no_skip_november_2027':
      return { best: month.setDaysInMonth, next: month.daysInMonth };
    case 'december_100_2026':
    case 'december_100_2027':
      return { best: month.pushupsOnDay, next: 100 };
    case 'fresh_start_2027':
      return { best: month.setCount, next: 20 };
    case 'heart_work_2027':
      return { best: month.playDayCount, next: 14 };
    case 'march_on_2027':
      return { best: month.walkMeters, next: 50_000 };
    case 'core_april_2027':
      return { best: month.sitUps, next: 1_000 };
    case 'squad_may_2027':
      return { best: month.contestsFinished, next: 3 };
    case 'halfway_2027':
      return { best: streakDays, next: 30 };
    case 'heat_check_2027':
      return { best: month.consecutiveSetDays, next: 10 };
    case 'plank_august_2027':
      return { best: month.plankSeconds, next: 30 * 60 };
    case 'back_at_it_2027':
      return { best: month.setCount, next: 25 };
    default:
      return null;
  }
}
