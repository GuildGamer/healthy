import { BADGE_ACTIVE_IDS } from '@product/contract';
import { describe, expect, it } from 'vitest';
import { buildBadgeBook } from './badge-book.js';
import type { BookFacts } from './badge-progress.js';

const emptyFacts: BookFacts = {
  bestByMetric: new Map(),
  streakDays: 0,
  streakWeeks: 0,
  activeDayCount: 0,
  personalBestDayCount: 0,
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

describe('buildBadgeBook', () => {
  it('shows the five badges, and no retired one that was never earned', () => {
    const book = buildBadgeBook({
      awards: [],
      stats: new Map(),
      facts: emptyFacts,
    });

    expect(book.earnedCount).toBe(0);
    expect(book.totalCount).toBe(5);
    expect(book.rarestHeld).toBeNull();
    expect(book.pinnedBadgeId).toBeNull();

    const champion = book.slots.find(
      (slot) => slot.hidden === false && slot.badge.id === 'champion',
    );
    expect(champion).toMatchObject({ hidden: false, earnedAt: null, level: 0 });

    expect(book.slots.map((slot) => (slot.hidden ? null : slot.badge.id))).toEqual([
      ...BADGE_ACTIVE_IDS,
    ]);
  });

  it('names the rarest held badge when rarity is known', () => {
    const book = buildBadgeBook({
      awards: [
        {
          badgeId: 'champion',
          level: 0,
          count: 1,
          firstEarnedAt: new Date('2026-12-01T10:00:00.000Z'),
          lastEarnedAt: new Date('2026-12-01T10:00:00.000Z'),
        },
        {
          badgeId: 'pushup_power',
          level: 3,
          count: 1,
          firstEarnedAt: new Date('2026-12-02T10:00:00.000Z'),
          lastEarnedAt: new Date('2026-12-17T10:00:00.000Z'),
        },
      ],
      stats: new Map([
        ['champion:0', { holders: 800, activeMembers: 1_000 }],
        ['pushup_power:3', { holders: 24, activeMembers: 1_000 }],
      ]),
      facts: {
        ...emptyFacts,
        bestByMetric: new Map([['pushups', 100]]),
      },
    });

    // Push-up power is retired: still theirs, but not one of the five.
    expect(book.earnedCount).toBe(1);
    expect(book.slots).toHaveLength(6);
    expect(book.slots[5]).toMatchObject({ badge: { id: 'pushup_power' }, progress: { next: null } });
    expect(book.rarestHeld).toMatchObject({
      badgeId: 'pushup_power',
      name: 'Push-up power',
    });
    expect(book.rarestHeld?.rarity?.share).toBe(0.024);
  });

  it('keeps a pin only when that badge is still held', () => {
    const held = buildBadgeBook({
      awards: [
        {
          badgeId: 'pushup_power',
          level: 3,
          count: 1,
          firstEarnedAt: new Date('2026-12-17T10:00:00.000Z'),
          lastEarnedAt: new Date('2026-12-17T10:00:00.000Z'),
        },
      ],
      stats: new Map(),
      facts: emptyFacts,
      pinnedBadgeId: 'pushup_power',
    });
    const stale = buildBadgeBook({
      awards: [],
      stats: new Map(),
      facts: emptyFacts,
      pinnedBadgeId: 'pushup_power',
    });

    expect(held.pinnedBadgeId).toBe('pushup_power');
    expect(stale.pinnedBadgeId).toBeNull();
  });
});
