import { badgeDefinitionById, type BadgesDetailOutput } from '@product/contract';
import { detailContent } from './detail-content';

function detail(overrides: Partial<BadgesDetailOutput> = {}): BadgesDetailOutput {
  const badge = badgeDefinitionById('leg_day');
  if (!badge) {
    throw new Error('leg_day');
  }

  return {
    badge,
    ladder: [
      { level: 1, threshold: 50, earnedAt: '2026-11-28T10:00:00.000Z' },
      { level: 2, threshold: 100, earnedAt: '2026-12-06T10:00:00.000Z' },
      { level: 3, threshold: 200, earnedAt: null },
    ],
    rarity: null,
    best: 162,
    remaining: 38,
    proof: { summary: 'The set: 162 squats', proofClipId: 'clip-1' },
    level: 2,
    count: 1,
    earnedAt: '2026-11-28T10:00:00.000Z',
    ...overrides,
  };
}

describe('detailContent', () => {
  it('uses what is left as the numeral when the next level is open', () => {
    const content = detailContent(detail());

    expect(content.numeral).toBe('38');
    expect(content.caption).toBe('more squats in one set for gold');
    expect(content.nextOpen).toBe(true);
    expect(content.ladder?.[2]?.best).toBe('Best 162');
  });

  it('uses rarity as the numeral when gold is held', () => {
    const content = detailContent(
      detail({
        remaining: null,
        level: 3,
        rarity: { holders: 24, activeMembers: 1_000, share: 0.024, band: 'rare' },
        ladder: [
          { level: 1, threshold: 50, earnedAt: '2026-11-28T10:00:00.000Z' },
          { level: 2, threshold: 100, earnedAt: '2026-12-06T10:00:00.000Z' },
          { level: 3, threshold: 200, earnedAt: '2026-12-17T10:00:00.000Z' },
        ],
      }),
    );

    expect(content.numeral).toBe('3%');
    expect(content.nextOpen).toBe(false);
    expect(content.canPin).toBe(true);
  });

  it('paints contest honors on the streak card', () => {
    const badge = badgeDefinitionById('champion');
    if (!badge) {
      throw new Error('champion');
    }

    const content = detailContent(
      detail({
        badge,
        ladder: [],
        remaining: null,
        level: 0,
        count: 4,
        earnedAt: '2026-12-14T10:00:00.000Z',
      }),
    );

    expect(content.kind).toBe('streak');
    expect(content.count).toBe(4);
    expect(content.eyebrow).toBe('Contest');
  });
});
