import { badgeDefinitionById, type BadgesDetailOutput } from '@product/contract';
import { detailContent } from './detail-content';

function badgeDetail(id: string, overrides: Partial<BadgesDetailOutput> = {}): BadgesDetailOutput {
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
      headline: 'Do an activity 3 days a week for 26 weeks.',
      support: 'Your best run: 41 weeks.',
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
    ).toBe('Do an activity 3 days a week for 52 weeks.');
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
    expect(detailContent(badgeDetail('star_jumper', { best: 64, remaining: 86 }))).toMatchObject({
      headline: 'Beat your 64.',
      support: 'One more is a new best.',
    });

    expect(detailContent(badgeDetail('iron_plank', { best: 45, remaining: 75 }))).toMatchObject({
      headline: 'Beat your 0:45.',
      support: 'Any more is a new best.',
    });

    expect(
      detailContent(badgeDetail('long_way_round', { best: 3_200, remaining: 6_800 })),
    ).toMatchObject({
      headline: 'Beat your 3.2 km.',
      support: 'Any more is a new best.',
    });

    expect(detailContent(badgeDetail('on_a_run', { best: 12, remaining: 18 }))).toMatchObject({
      headline: 'Do an activity 3 days a week for 8 weeks.',
      support: 'Your best run: 12 weeks.',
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
    expect(content.headline).toBe('Do an activity 3 days a week for 26 weeks.');
    expect(content.support).toBe('Your best run: 12 weeks.');
  });

  it('says the task and how far along it is for counted badges', () => {
    expect(detailContent(badgeDetail('toughest_rival', { best: 2 }))).toMatchObject({
      headline: 'Beat your own record for any activity on 20 days.',
      support: '2 done, 18 to go.',
    });
    expect(detailContent(badgeDetail('long_game', { best: 12 }))).toMatchObject({
      headline: 'Do an activity on 50 days.',
      support: '12 done, 38 to go.',
    });
  });

  it('says how to win a contest badge before it is won', () => {
    expect(detailContent(badgeDetail('champion'))).toMatchObject({
      showName: true,
      headline: 'Win a contest.',
      support: 'With 4 people or more.',
    });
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
      detailContent(badgeDetail('pushup_power', { ...earnedSilver, nextRarity: rarity(0, 0) }))
        .pill,
    ).toBe('Nobody has gold yet');
    expect(
      detailContent(badgeDetail('pushup_power', { ...earnedSilver, nextRarity: rarity(0.01) }))
        .pill,
    ).toBe('Only 1% have gold');
    expect(
      detailContent(badgeDetail('pushup_power', { ...earnedSilver, nextRarity: rarity(0.05) }))
        .pill,
    ).toBe('Only 5% have gold');
    expect(
      detailContent(badgeDetail('pushup_power', { ...earnedSilver, nextRarity: rarity(0.051) }))
        .pill,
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

  it('uses the badge name and story when there is nothing left to climb', () => {
    const content = detailContent(
      badgeDetail('comeback', {
        remaining: null,
        earnedAt: '2026-12-14T10:00:00.000Z',
        rarity: rarity(0.01),
        count: 1,
      }),
    );

    expect(content.showName).toBe(false);
    expect(content.headline).toBe('Comeback');
    expect(content.pill).toBe('Only 1% have it');
    expect(content.canPin).toBe(true);
  });
});
