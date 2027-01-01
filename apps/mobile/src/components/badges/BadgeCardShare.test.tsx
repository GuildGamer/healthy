import { badgeDefinitionById, type BadgesDetailOutput } from '@product/contract';
import { render, screen } from '@testing-library/react-native';
import { BadgeCardShare } from './BadgeCardShare';
import { badgeShareContent } from './badge-share-content';
import { visualOf } from './types';

function detail(): BadgesDetailOutput {
  const badge = badgeDefinitionById('pushup_power');
  if (!badge?.levels) {
    throw new Error('pushup_power');
  }

  return {
    badge,
    level: 2,
    best: 75,
    count: 1,
    earnedAt: '2026-12-19T10:00:00.000Z',
    rarity: null,
    remaining: null,
    proof: null,
    ladder: [
      { level: 1, threshold: badge.levels.thresholds[0], earnedAt: '2026-12-01T10:00:00.000Z' },
      { level: 2, threshold: badge.levels.thresholds[1], earnedAt: '2026-12-19T10:00:00.000Z' },
      { level: 3, threshold: badge.levels.thresholds[2], earnedAt: null },
    ],
  };
}

describe('BadgeCardShare', () => {
  // The card adds the year to a date from another year, so the test picks its own today.
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-20T12:00:00.000Z') });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('keeps a 12-letter owner name on a three-stat card', () => {
    const badge = badgeDefinitionById('pushup_power');
    if (!badge) {
      throw new Error('pushup_power');
    }

    render(
      <BadgeCardShare
        badge={visualOf(badge)}
        content={badgeShareContent({
          badge,
          sharedLevel: 2,
          moment: 'card',
          size: 'chat',
          detail: detail(),
          ownerName: 'Maximilianus',
        })}
        corners="square"
        height={337.5}
        level={2}
        size="chat"
        width={270}
      />,
    );

    expect(screen.getByText('Maximilianus')).toBeTruthy();
    expect(screen.getByText('19 Dec')).toBeTruthy();
    expect(screen.getByText('75')).toBeTruthy();
  });
});
