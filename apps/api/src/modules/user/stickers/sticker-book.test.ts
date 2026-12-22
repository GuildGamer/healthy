import { STICKER_LAUNCH_COUNT } from '@product/contract';
import { describe, expect, it } from 'vitest';
import { buildStickerBook } from './sticker-book.js';
import type { BookFacts } from './sticker-progress.js';

const emptyFacts: BookFacts = {
  bestByMetric: new Map(),
  streakDays: 0,
  month: {
    month: '2026-12',
    setCount: 0,
    playDayCount: 0,
    consecutiveSetDays: 0,
    burpees: 0,
    sitUps: 0,
    plankSeconds: 0,
    walkMeters: 0,
    pushupsOnDay: 0,
    setDaysInMonth: 0,
    daysInMonth: 31,
    contestsFinished: 0,
  },
};

describe('buildStickerBook', () => {
  it('shows the on-ramp as not yet and hides unearned hidden stickers', () => {
    const book = buildStickerBook({
      awards: [],
      stats: new Map(),
      facts: emptyFacts,
      currentMonth: '2026-12',
    });

    expect(book.earnedCount).toBe(0);
    expect(book.totalCount).toBe(STICKER_LAUNCH_COUNT);
    expect(book.rarestHeld).toBeNull();

    const firstRep = book.slots.find(
      (slot) => slot.hidden === false && slot.sticker.id === 'first_rep',
    );
    expect(firstRep).toMatchObject({ hidden: false, earnedAt: null, level: 0 });

    const hidden = book.slots.filter((slot) => slot.hidden);
    expect(hidden.length).toBe(7);
    expect(hidden[0]).toEqual({ hidden: true, shape: 'blob' });
  });

  it('names the rarest held sticker when rarity is known', () => {
    const book = buildStickerBook({
      awards: [
        {
          stickerId: 'first_rep',
          level: 0,
          count: 1,
          firstEarnedAt: new Date('2026-12-01T10:00:00.000Z'),
          lastEarnedAt: new Date('2026-12-01T10:00:00.000Z'),
        },
        {
          stickerId: 'pushup_power',
          level: 3,
          count: 1,
          firstEarnedAt: new Date('2026-12-02T10:00:00.000Z'),
          lastEarnedAt: new Date('2026-12-17T10:00:00.000Z'),
        },
      ],
      stats: new Map([
        ['first_rep:0', { holders: 800, activeMembers: 1_000 }],
        ['pushup_power:3', { holders: 24, activeMembers: 1_000 }],
      ]),
      facts: {
        ...emptyFacts,
        bestByMetric: new Map([['pushups', 100]]),
      },
      currentMonth: '2026-12',
    });

    expect(book.earnedCount).toBe(2);
    expect(book.rarestHeld).toMatchObject({
      stickerId: 'pushup_power',
      name: 'Push-up power',
    });
    expect(book.rarestHeld?.rarity?.share).toBe(0.024);
  });
});
