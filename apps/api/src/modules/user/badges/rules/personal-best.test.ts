import { describe, expect, it } from 'vitest';
import { personalBestFrom, type PersonalBestRow } from './personal-best.js';

const NOW = new Date('2026-12-22T10:00:00Z');
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);
const set = (count: number, at: Date, extra: Partial<PersonalBestRow> = {}): PersonalBestRow => ({
  metric: 'pushups',
  source: 'in_app_pose',
  count,
  durationSeconds: null,
  distanceMeters: null,
  endedAt: at,
  createdAt: at,
  ...extra,
});

describe('personalBestFrom', () => {
  it('calls a set that beats every earlier one a personal best, skipping the set itself', () => {
    const rows = [
      set(30, minutesAgo(60 * 24)),
      set(38, minutesAgo(60 * 48)),
      set(40, minutesAgo(1)),
    ];
    expect(personalBestFrom(rows, 'pushups', 40, NOW)).toEqual({
      previousBest: 38,
      isPersonalBest: true,
    });
  });

  it('works before the set has synced', () => {
    const rows = [set(30, minutesAgo(60 * 24))];
    expect(personalBestFrom(rows, 'pushups', 40, NOW)).toEqual({
      previousBest: 30,
      isPersonalBest: true,
    });
  });

  it('is not a personal best when it ties or falls short', () => {
    const rows = [set(40, minutesAgo(60 * 24)), set(40, minutesAgo(1))];
    expect(personalBestFrom(rows, 'pushups', 40, NOW).isPersonalBest).toBe(false);
    expect(personalBestFrom(rows, 'pushups', 35, NOW).isPersonalBest).toBe(false);
  });

  it('does not count a first-ever set', () => {
    expect(personalBestFrom([set(40, minutesAgo(1))], 'pushups', 40, NOW)).toEqual({
      previousBest: null,
      isPersonalBest: false,
    });
  });

  it('only counts camera-counted sets of the same activity', () => {
    const rows = [
      set(90, minutesAgo(60 * 24), { source: 'manual' }),
      set(90, minutesAgo(60 * 24), { metric: 'squats' }),
      set(20, minutesAgo(60 * 24)),
    ];
    expect(personalBestFrom(rows, 'pushups', 40, NOW)).toEqual({
      previousBest: 20,
      isPersonalBest: true,
    });
  });

  it('uses plank seconds', () => {
    const rows = [set(0, minutesAgo(60 * 24), { metric: 'plank', durationSeconds: 60 })];
    expect(personalBestFrom(rows, 'plank', 75, NOW).isPersonalBest).toBe(true);
  });
});
