import type { StickersBookOutput } from '@product/contract';
import { stickerDefinitionById } from '@product/contract';
import { formatRarityPercent } from './announcement-content';
import { bookSections, bookSummary } from './book-content';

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
  const sticker = stickerDefinitionById(id);
  if (!sticker) {
    throw new Error(id);
  }

  return {
    hidden: false as const,
    sticker,
    level: overrides.level ?? 0,
    count: overrides.count ?? 0,
    progress:
      overrides.best != null
        ? { best: overrides.best, next: overrides.next ?? null }
        : sticker.levels
          ? { best: 0, next: sticker.levels.thresholds[0] }
          : null,
    earnedAt: overrides.earnedAt ?? null,
  };
}

const emptyBook: StickersBookOutput = {
  earnedCount: 0,
  totalCount: 30,
  rarestHeld: null,
  slots: [
    entry('first_rep'),
    entry('in_the_game'),
    entry('got_em'),
    entry('squad_up'),
    { hidden: true, shape: 'blob' },
  ],
};

describe('bookSummary', () => {
  it('names the rarest held sticker', () => {
    expect(
      bookSummary(
        {
          ...emptyBook,
          earnedCount: 14,
          rarestHeld: {
            stickerId: 'pushup_power',
            name: 'Push-up power',
            rarity: { holders: 24, activeMembers: 1_000, share: 0.024, band: 'rare' },
          },
        },
        formatRarityPercent,
      ),
    ).toBe('14 of 30 · your rarest is Push-up power, held by 3%');
  });
});

describe('bookSections', () => {
  it('shows the on-ramp as not yet and hidden slots as keep playing', () => {
    const sections = bookSections(emptyBook, '2026-12', 9);
    const firsts = sections.find((section) => section.id === 'firsts');
    const hidden = sections.find((section) => section.id === 'hidden');

    expect(firsts?.tiles).toHaveLength(4);
    expect(firsts?.tiles[0]?.state).toBe('locked');
    expect(firsts?.tiles[0]?.accessibilityLabel).toContain('First rep, not yet');
    expect(hidden?.tiles[0]?.state).toBe('hidden');
    expect(hidden?.tiles[0]?.stateLine).toBe('Keep playing');
  });

  it('labels a gold ladder the way VoiceOver should read it', () => {
    const book: StickersBookOutput = {
      earnedCount: 1,
      totalCount: 30,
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
