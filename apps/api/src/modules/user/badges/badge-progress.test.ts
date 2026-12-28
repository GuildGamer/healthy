import { badgeDefinitionById } from '@product/contract';
import { describe, expect, it } from 'vitest';
import { progressFor, remainingFor, type BookFacts } from './badge-progress.js';

const facts: BookFacts = {
  bestByMetric: new Map([['squats', 162]]),
  streakDays: 12,
  streakWeeks: 12,
  activeDayCount: 86,
  personalBestDayCount: 14,
  month: {
    month: '2026-12',
    setCount: 4,
    playDayCount: 4,
    consecutiveSetDays: 2,
    burpees: 0,
    sitUps: 0,
    plankSeconds: 0,
    walkMeters: 0,
    pushupsOnDay: 61,
    setDaysInMonth: 4,
    daysInMonth: 31,
    contestsFinished: 0,
  },
};

describe('progressFor', () => {
  it.each([
    ['on_a_run', 1, 12, 26],
    ['long_game', 1, 86, 150],
    ['toughest_rival', 0, 14, 20],
  ])('measures %s against its next level', (id, level, best, next) => {
    const badge = badgeDefinitionById(id);
    if (!badge) {
      throw new Error(`${id} missing`);
    }

    const progress = progressFor(badge, facts, level);
    expect(progress).toEqual({ best, next });
    expect(remainingFor(progress)).toBe(next - best);
  });

  it('has no next level for a retired badge', () => {
    const badge = badgeDefinitionById('leg_day');
    if (!badge) {
      throw new Error('leg_day missing');
    }

    expect(progressFor(badge, facts, 2)).toEqual({ best: 162, next: null });
  });

  it('tracks December 100 from today\'s camera push-ups', () => {
    const badge = badgeDefinitionById('december_100_2026');
    if (!badge) {
      throw new Error('december_100_2026 missing');
    }

    expect(progressFor(badge, facts, 0)).toEqual({ best: 61, next: 100 });
  });
});
