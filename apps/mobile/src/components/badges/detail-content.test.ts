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

function badgeDetail(
  id: string,
  overrides: Partial<BadgesDetailOutput> = {},
): BadgesDetailOutput {
  const badge = badgeDefinitionById(id);
  if (!badge) {
    throw new Error(id);
  }

  const thresholds = badge.levels?.thresholds;
  return {
    badge,
    ladder: thresholds
      ? thresholds.map((threshold, index) => ({
          level: index + 1,
          threshold,
          earnedAt: null,
        }))
      : [],
    rarity: null,
    nextRarity: null,
    best: 0,
    remaining: thresholds?.[0] ?? null,
    proof: null,
    level: 0,
    count: 0,
    earnedAt: null,
    ...overrides,
  };
}

function rarity(share: number, holders = Math.round(share * 1_000)) {
  return { holders, activeMembers: 1_000, share, band: 'rare' as const };
}

describe('badge page copy', () => {
  it('writes close copy for all four units', () => {
    expect(
      detailContent(
        badgeDetail('pushup_power', {
          level: 2,
          best: 82,
          remaining: 18,
          earnedAt: '2026-11-28T10:00:00.000Z',
        }),
      ),
    ).toMatchObject({
      showName: true,
      headline: '18 more turns it gold.',
      support: 'You’ve already done 82.',
    });

    expect(
      detailContent(
        badgeDetail('iron_plank', {
          best: 100,
          remaining: 20,
        }),
      ),
    ).toMatchObject({
      headline: '20 seconds and it’s yours.',
      support: 'You’ve already held 1:40.',
    });

    expect(
      detailContent(
        badgeDetail('long_way_round', {
          level: 1,
          best: 12_400,
          remaining: 2_600,
          earnedAt: '2026-11-28T10:00:00.000Z',
        }),
      ),
    ).toMatchObject({
      headline: '2.6 km turns it silver.',
      support: 'You’ve already walked 12.4 km.',
    });

    expect(
      detailContent(
        badgeDetail('on_a_run', {
          level: 1,
          best: 41,
          remaining: 19,
          earnedAt: '2026-11-28T10:00:00.000Z',
        }),
      ),
    ).toMatchObject({
      headline: '19 days turn it silver.',
      support: 'You’re already 41 days in.',
    });
  });

  it('uses the singular close lines', () => {
    expect(
      detailContent(
        badgeDetail('pushup_power', {
          level: 2,
          best: 99,
          remaining: 1,
          earnedAt: '2026-11-28T10:00:00.000Z',
        }),
      ).headline,
    ).toBe('1 more turns it gold.');

    expect(
      detailContent(
        badgeDetail('iron_plank', {
          level: 1,
          best: 179,
          remaining: 1,
          earnedAt: '2026-11-28T10:00:00.000Z',
        }),
      ).headline,
    ).toBe('1 second turns it silver.');

    expect(
      detailContent(
        badgeDetail('on_a_run', {
          level: 2,
          best: 99,
          remaining: 1,
          earnedAt: '2026-11-28T10:00:00.000Z',
        }),
      ).headline,
    ).toBe('1 day turns it gold.');
  });

  it('treats a ratio of exactly 0.5 as close', () => {
    const content = detailContent(
      badgeDetail('star_jumper', {
        best: 75,
        remaining: 75,
      }),
    );

    expect(content.ratio).toBe(0.5);
    expect(content.headline).toBe('75 more and it’s yours.');
  });

  it('writes far copy for all four units', () => {
    expect(
      detailContent(badgeDetail('star_jumper', { best: 64, remaining: 86 })),
    ).toMatchObject({
      headline: 'Beat your 64.',
      support: 'One more is a new best.',
    });

    expect(
      detailContent(badgeDetail('iron_plank', { best: 45, remaining: 75 })),
    ).toMatchObject({
      headline: 'Beat your 0:45.',
      support: 'Any more is a new best.',
    });

    expect(
      detailContent(badgeDetail('long_way_round', { best: 3_200, remaining: 6_800 })),
    ).toMatchObject({
      headline: 'Beat your 3.2 km.',
      support: 'Any more is a new best.',
    });

    expect(
      detailContent(badgeDetail('on_a_run', { best: 12, remaining: 18 })),
    ).toMatchObject({
      headline: 'Day 12. Keep it going.',
      support: 'Bronze is at 30 days.',
    });
  });

  it('asks for a first mark when there is no best yet', () => {
    expect(detailContent(badgeDetail('star_jumper'))).toMatchObject({
      headline: 'Set your first mark.',
      support: 'Bronze is at 150.',
      pill: null,
    });
  });

  it('lands a run shorter than a held level in far', () => {
    const content = detailContent(
      badgeDetail('on_a_run', {
        level: 1,
        best: 12,
        remaining: 48,
        earnedAt: '2026-11-01T10:00:00.000Z',
      }),
    );

    expect(content.ratio).toBeLessThan(0.5);
    expect(content.headline).toBe('Day 12. Keep it going.');
    expect(content.support).toBe('Silver is at 60 days.');
  });

  it('writes rarity copy and hides the pill when it should', () => {
    const earnedSilver = {
      level: 2,
      best: 82,
      remaining: 18,
      earnedAt: '2026-11-28T10:00:00.000Z',
    };

    expect(detailContent(badgeDetail('pushup_power', earnedSilver)).pill).toBeNull();
    expect(
      detailContent(badgeDetail('pushup_power', { ...earnedSilver, nextRarity: undefined })).pill,
    ).toBeNull();
    expect(
      detailContent(
        badgeDetail('pushup_power', { ...earnedSilver, nextRarity: rarity(0, 0) }),
      ).pill,
    ).toBe('Nobody has gold yet');
    expect(
      detailContent(
        badgeDetail('pushup_power', { ...earnedSilver, nextRarity: rarity(0.01) }),
      ).pill,
    ).toBe('Only 1% have gold');
    expect(
      detailContent(
        badgeDetail('pushup_power', { ...earnedSilver, nextRarity: rarity(0.05) }),
      ).pill,
    ).toBe('Only 5% have gold');
    expect(
      detailContent(
        badgeDetail('pushup_power', { ...earnedSilver, nextRarity: rarity(0.051) }),
      ).pill,
    ).toBe('6% have gold');
    expect(
      detailContent(
        badgeDetail('pushup_power', {
          best: 82,
          remaining: 18,
          nextRarity: rarity(0.01),
        }),
      ).pill,
    ).toBeNull();
  });
});
