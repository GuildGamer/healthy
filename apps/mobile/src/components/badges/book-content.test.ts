import type { BadgesBookOutput } from '@product/contract';
import { badgeDefinitionById } from '@product/contract';
import { formatRarityPercent } from './announcement-content';
import { bookSections, bookSummary, newestTiles, sheetBadgeIds } from './book-content';

function entry(
  id: string,
  overrides: Partial<{
    level: number;
    count: number;
    earnedAt: string | null;
    best: number;
    next: number | null;
  }> = {},
) {
  const badge = badgeDefinitionById(id);
  if (!badge) {
    throw new Error(id);
  }

  return {
    hidden: false as const,
    badge,
    level: overrides.level ?? 0,
    count: overrides.count ?? 0,
    progress:
      overrides.best != null
        ? { best: overrides.best, next: overrides.next ?? null }
        : badge.levels
          ? { best: 0, next: badge.levels.thresholds[0] }
          : null,
    earnedAt: overrides.earnedAt ?? null,
  };
}

const emptyBook: BadgesBookOutput = {
  earnedCount: 0,
  totalCount: 26,
  rarestHeld: null,
  slots: [
    entry('champion'),
    entry('comeback'),
    entry('photo_finish'),
    entry('squad_up'),
    { hidden: true, shape: 'blob' },
  ],
};

describe('bookSummary', () => {
  it('names the rarest held badge', () => {
    expect(
      bookSummary(
        {
          ...emptyBook,
          earnedCount: 14,
          rarestHeld: {
            badgeId: 'pushup_power',
            name: 'Push-up power',
            rarity: { holders: 24, activeMembers: 1_000, share: 0.024, band: 'rare' },
          },
        },
        formatRarityPercent,
      ),
    ).toBe('14 of 26 · your rarest is Push-up power, held by 3%');
  });
});

describe('bookSections', () => {
  it('shows unearned badges as not yet and hidden slots as keep playing', () => {
    const sections = bookSections(emptyBook, '2026-12', 9);
    const contests = sections.find((section) => section.id === 'contests');
    const hidden = sections.find((section) => section.id === 'hidden');

    expect(sections.map((section) => section.id)).not.toContain('firsts');
    expect(contests?.tiles).toHaveLength(4);
    expect(contests?.tiles[0]?.state).toBe('locked');
    expect(contests?.tiles[0]?.accessibilityLabel).toContain('Champion, not yet');
    expect(hidden?.tiles[0]?.state).toBe('hidden');
    expect(hidden?.tiles[0]?.stateLine).toBe('Keep playing');
  });

  it('labels a gold ladder the way VoiceOver should read it', () => {
    const book: BadgesBookOutput = {
      earnedCount: 1,
      totalCount: 26,
      rarestHeld: null,
      slots: [
        entry('pushup_power', {
          level: 3,
          earnedAt: '2026-12-17T10:00:00.000Z',
          best: 100,
          next: null,
        }),
      ],
    };

    const tile = bookSections(book, '2026-12', 9).find((section) => section.id === 'strength')
      ?.tiles[0];

    expect(tile?.stateLine).toBe('Gold');
    expect(tile?.isNew).toBe(true);
    expect(tile?.accessibilityLabel).toBe('Push-up power, gold, earned 17 December');
  });
});

describe('the strip and the sheet', () => {
  const earnedAt = (day: number) => `2026-12-${String(day).padStart(2, '0')}T10:00:00.000Z`;
  const book: BadgesBookOutput = {
    earnedCount: 3,
    totalCount: 26,
    rarestHeld: null,
    slots: [
      entry('pushup_power', { level: 2, earnedAt: earnedAt(10), best: 80, next: 100 }),
      entry('leg_day'),
      entry('champion', { earnedAt: earnedAt(14) }),
      entry('comeback', { earnedAt: earnedAt(2) }),
      { hidden: true, shape: 'blob' },
    ],
  };

  it('puts your newest earned badges first on the strip', () => {
    const newest = newestTiles(bookSections(book, '2026-12', 9), 5);
    expect(newest.map((tile) => tile.badgeId)).toEqual(['champion', 'pushup_power', 'comeback']);
  });

  it('pages through every badge you can open, hidden ones left out', () => {
    expect(sheetBadgeIds(bookSections(book, '2026-12', 9))).toEqual([
      'pushup_power',
      'leg_day',
      'champion',
      'comeback',
    ]);
  });
});
