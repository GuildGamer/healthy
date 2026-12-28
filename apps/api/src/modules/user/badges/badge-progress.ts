import { isBadgeActive, type BadgeDefinition, type BadgeProgress } from '@product/contract';
import { YEAR_ONE_STREAK_DAYS } from './constants/badges.js';
import { strengthAmount } from './rules/amount.js';
import type { ActivityRow } from './badge-history.js';
import type { LimitedMonthTally } from './types/badge-award.js';

export type BookFacts = {
  bestByMetric: ReadonlyMap<string, number>;
  streakDays: number;
  streakWeeks: number;
  /** Every day ever moved. */
  activeDayCount: number;
  /** Days on which any personal best fell. */
  personalBestDayCount: number;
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
  badge: BadgeDefinition,
  facts: BookFacts,
  heldLevel: number,
): BadgeProgress | null {
  if (badge.kind === 'ladder' && badge.levels) {
    const best = bestForLadder(badge, facts);
    return {
      best,
      next: isBadgeActive(badge.id) ? nextThreshold(badge.levels.thresholds, heldLevel) : null,
    };
  }

  if (badge.id === 'year_one') {
    return {
      best: facts.streakDays,
      next: heldLevel > 0 ? null : YEAR_ONE_STREAK_DAYS,
    };
  }

  if (badge.kind === 'limited') {
    return limitedProgress(badge.id, facts);
  }

  return null;
}

export function remainingFor(progress: BadgeProgress | null): number | null {
  if (!progress || progress.next === null) {
    return null;
  }

  return Math.max(0, progress.next - progress.best);
}

function bestForLadder(badge: BadgeDefinition, facts: BookFacts): number {
  switch (badge.levels?.unit) {
    case 'weeks':
      return facts.streakWeeks;
    case 'days_moved':
      return facts.activeDayCount;
    case 'best_days':
      return facts.personalBestDayCount;
  }

  if (!badge.metric) {
    return 0;
  }

  return facts.bestByMetric.get(badge.metric) ?? 0;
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

function limitedProgress(badgeId: string, facts: BookFacts): BadgeProgress | null {
  const target = limitedTarget(badgeId, facts);
  if (!target) {
    return null;
  }

  return { best: target.best, next: target.best >= target.next ? null : target.next };
}

function limitedTarget(
  badgeId: string,
  facts: BookFacts,
): { best: number; next: number } | null {
  const { month, streakDays } = facts;

  switch (badgeId) {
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
