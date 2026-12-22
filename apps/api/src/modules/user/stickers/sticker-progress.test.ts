import { stickerDefinitionById } from '@product/contract';
import { describe, expect, it } from 'vitest';
import { progressFor, remainingFor, type BookFacts } from './sticker-progress.js';

const facts: BookFacts = {
  bestByMetric: new Map([['squats', 162]]),
  streakDays: 12,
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
  it('reports the next squat threshold and what is left', () => {
    const sticker = stickerDefinitionById('leg_day');
    if (!sticker) {
      throw new Error('leg_day missing');
    }

    const progress = progressFor(sticker, facts, 2);
    expect(progress).toEqual({ best: 162, next: 200 });
    expect(remainingFor(progress)).toBe(38);
  });

  it('tracks December 100 from today\'s camera push-ups', () => {
    const sticker = stickerDefinitionById('december_100_2026');
    if (!sticker) {
      throw new Error('december_100_2026 missing');
    }

    expect(progressFor(sticker, facts, 0)).toEqual({ best: 61, next: 100 });
  });
});
