import { BADGE_CATALOGUE, badgeDefinitionById, type BadgesDetailOutput } from '@product/contract';
import {
  badgeShareContent,
  formatWonCount,
  parseBadgeShareMoment,
  shareBestValue,
  shareOwnerFirstName,
  unlockNameLines,
} from './badge-share-content';

function badge(id: string) {
  const definition = badgeDefinitionById(id);
  if (!definition) {
    throw new Error(id);
  }
  return definition;
}

function detail(id: string, overrides: Partial<BadgesDetailOutput> = {}): BadgesDetailOutput {
  const definition = badge(id);
  return {
    badge: definition,
    ladder: definition.levels
      ? [
          {
            level: 1,
            threshold: definition.levels.thresholds[0],
            earnedAt: '2026-12-19T10:00:00.000Z',
          },
          {
            level: 2,
            threshold: definition.levels.thresholds[1],
            earnedAt: '2026-12-19T10:00:00.000Z',
          },
          { level: 3, threshold: definition.levels.thresholds[2], earnedAt: null },
        ]
      : [],
    rarity: null,
    best: 82,
    remaining: null,
    proof: null,
    level: 2,
    count: 1,
    earnedAt: '2026-12-19T10:00:00.000Z',
    ...overrides,
  };
}

describe('badge share content', () => {
  it('treats a missing or unknown moment as the card', () => {
    expect(parseBadgeShareMoment(undefined)).toBe('card');
    expect(parseBadgeShareMoment('poster')).toBe('card');
    expect(parseBadgeShareMoment('unlock')).toBe('unlock');
  });

  it('writes unlock lines for all four ladder units', () => {
    expect(
      badgeShareContent({
        badge: badge('pushup_power'),
        sharedLevel: 2,
        moment: 'unlock',
        size: 'tall',
        detail: detail('pushup_power'),
        ownerName: 'Steven Chen',
      }).line,
    ).toBe('82 in one set. Silver unlocked.');

    expect(
      badgeShareContent({
        badge: badge('iron_plank'),
        sharedLevel: 1,
        moment: 'unlock',
        size: 'tall',
        detail: detail('iron_plank', { best: 132, level: 1 }),
        ownerName: 'Steven Chen',
      }).line,
    ).toBe('2:12 in one hold. Bronze unlocked.');

    expect(
      badgeShareContent({
        badge: badge('long_way_round'),
        sharedLevel: 1,
        moment: 'unlock',
        size: 'tall',
        detail: detail('long_way_round', { best: 12_400, level: 1 }),
        ownerName: 'Steven Chen',
      }).line,
    ).toBe('12.4 km in one walk. Bronze unlocked.');

    expect(
      badgeShareContent({
        badge: badge('on_a_run'),
        sharedLevel: 2,
        moment: 'unlock',
        size: 'tall',
        detail: detail('on_a_run', { best: 60, level: 2 }),
        ownerName: 'Steven Chen',
      }).line,
    ).toBe('60 weeks in a row. Silver unlocked.');
  });

  it('uses the threshold when two levels were earned at once', () => {
    expect(shareBestValue({ sharedLevel: 1, heldLevel: 2, best: 82, threshold: 40 })).toBe(40);
    expect(
      badgeShareContent({
        badge: badge('pushup_power'),
        sharedLevel: 1,
        moment: 'unlock',
        size: 'tall',
        detail: detail('pushup_power', { level: 2, best: 82 }),
        ownerName: 'Steven',
      }).line,
    ).toBe('40 in one set. Bronze unlocked.');
  });

  it('writes a share line for every badge without a ladder', () => {
    const lines = Object.fromEntries(
      BADGE_CATALOGUE.filter((entry) => entry.kind !== 'ladder').map((entry) => [
        entry.id,
        badgeShareContent({
          badge: entry,
          sharedLevel: 0,
          moment: 'unlock',
          size: 'chat',
          detail: detail(entry.id, { best: null, level: 0, count: 2 }),
          ownerName: 'Steven Chen',
        }).line,
      ]),
    );

    expect(lines.champion).toBe('Top of the board.');
    expect(lines.comeback).toBe('Last at halfway. Won anyway.');
    expect(lines.photo_finish).toBe('Won by a hair.');
    expect(lines.fastest_set).toBe('Fastest set in the contest.');
    expect(lines.best_set).toBe('Biggest set in the contest.');
    expect(lines.biggest_day).toBe('Biggest day of the contest.');
    expect(lines.iron_week).toBe('Seven days. Played every one.');
    expect(lines.squad_up).toBe('I hosted. Five or more finished.');
    expect(lines.early_bird).toBe('Ten sets before the city woke.');
    expect(lines.after_dark).toBe('Ten sets after dark.');
    expect(lines.giant_slayer).toBe('They had double my best. I won.');
    expect(lines.last_minute).toBe('Took first in the final hour.');
    expect(lines.year_one).toBe('365 days. Not one missed.');
    expect(lines.run_it_back).toBe('Same rival, different result.');
    expect(lines.perfect_week).toBe('Every card, every day.');
    expect(lines.double_up).toBe('Two personal bests, one day.');
    expect(lines.december_100_2026).toBe('100 push-ups in one day in December.');
    expect(lines.no_skip_november_2026).toBe('A set every day of November.');
  });

  it('counts a repeatable badge as Once or n times', () => {
    expect(formatWonCount(1)).toBe('Once');
    expect(formatWonCount(3)).toBe('3 times');

    const once = badgeShareContent({
      badge: badge('comeback'),
      sharedLevel: 0,
      moment: 'card',
      size: 'tall',
      detail: detail('comeback', { count: 1, best: null, level: 0 }),
      ownerName: 'Steven Chen',
      now: new Date('2026-12-26T12:00:00.000Z'),
    });
    const thrice = badgeShareContent({
      badge: badge('comeback'),
      sharedLevel: 0,
      moment: 'card',
      size: 'tall',
      detail: detail('comeback', { count: 3, best: null, level: 0 }),
      ownerName: 'Steven Chen',
      now: new Date('2026-12-26T12:00:00.000Z'),
    });

    expect(once.stats[0]).toEqual({ label: 'Won', value: 'Once' });
    expect(thrice.stats[0]).toEqual({ label: 'Won', value: '3 times' });
  });

  it('keeps only the first name and drops an empty owner', () => {
    expect(shareOwnerFirstName('Steven Chen')).toBe('Steven');
    expect(shareOwnerFirstName('')).toBe('');

    const named = badgeShareContent({
      badge: badge('giant_slayer'),
      sharedLevel: 0,
      moment: 'card',
      size: 'tall',
      detail: detail('giant_slayer', { best: null, level: 0 }),
      ownerName: 'Steven Chen',
      now: new Date('2026-12-26T12:00:00.000Z'),
    });
    const unnamed = badgeShareContent({
      badge: badge('giant_slayer'),
      sharedLevel: 0,
      moment: 'card',
      size: 'tall',
      detail: detail('giant_slayer', { best: null, level: 0 }),
      ownerName: '',
      now: new Date('2026-12-26T12:00:00.000Z'),
    });

    expect(named.stats.map((stat) => stat.label)).toEqual(['Earned', 'Owner']);
    expect(unnamed.stats.map((stat) => stat.label)).toEqual(['Earned']);
  });

  it('falls back to the threshold and drops Earned when detail failed', () => {
    const content = badgeShareContent({
      badge: badge('pushup_power'),
      sharedLevel: 2,
      moment: 'card',
      size: 'tall',
      detail: null,
      ownerName: 'Steven Chen',
    });

    expect(content.line).toBe('Chest to the floor, every one.');
    expect(content.stats).toEqual([
      { label: 'Best set', value: '75' },
      { label: 'Owner', value: 'Steven' },
    ]);
  });

  it('breaks a long unlock name at the most even space', () => {
    expect(unlockNameLines('On a run', 'tall')).toEqual(['On a run']);
    expect(unlockNameLines('Long way round', 'tall')).toEqual(['Long way', 'round']);
    expect(unlockNameLines('Push-up power', 'tall')).toEqual(['Push-up', 'power']);
    expect(unlockNameLines('Last-minute', 'tall')).toEqual(['Last-minute']);
    expect(unlockNameLines('Push-up power', 'chat')).toEqual(['Push-up power']);
  });

  it('turns a gold unlock gold and keeps year one amber', () => {
    const gold = badgeShareContent({
      badge: badge('pushup_power'),
      sharedLevel: 3,
      moment: 'unlock',
      size: 'tall',
      detail: detail('pushup_power', { level: 3, best: 104 }),
      ownerName: 'Steven',
    });
    const yearOne = badgeShareContent({
      badge: badge('year_one'),
      sharedLevel: 0,
      moment: 'unlock',
      size: 'tall',
      detail: detail('year_one', { best: null, level: 0 }),
      ownerName: 'Steven',
    });

    expect(gold.unlock.background).toBe('#F2A51C');
    expect(gold.ink).toBe('#0B1220');
    expect(yearOne.unlock.background).toBe('#F2A51C');
    expect(yearOne.chip).toBe('Streak');
    expect(yearOne.frame).toBe('gold');
  });
});
