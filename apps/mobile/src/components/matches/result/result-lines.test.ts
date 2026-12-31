import { badgeDefinitionById, type BadgePendingEvent } from '@product/contract';
import { liveBoard, standing } from '../testing/match-fixtures';
import { badgeHeadline, neighbourGap, placeHeadline, podiumHeadline } from './result-lines';

const DAY_MS = 86_400_000;
const START = new Date('2026-12-01T00:00:00.000Z').getTime();

type Scores = readonly [name: string, score: number][];

/** Push-ups over a week unless told otherwise; the name "You" is you. */
function board(scores: Scores, overrides: Parameters<typeof liveBoard>[0] = {}) {
  return liveBoard({
    metric: 'pushups',
    scoringMode: 'cumulative_total',
    startsAt: new Date(START).toISOString(),
    endsAt: new Date(START + 7 * DAY_MS).toISOString(),
    status: 'completed',
    standings: scores.map(([name, score], index) =>
      standing({
        userId: name.toLowerCase(),
        displayName: name,
        isYou: name === 'You',
        rank: index + 1,
        score,
      }),
    ),
    ...overrides,
  });
}

function badge(badgeId: string): BadgePendingEvent {
  return {
    id: `event-${badgeId}`,
    badgeId,
    badge: badgeDefinitionById(badgeId)!,
    level: 0,
    sourceKind: 'match_settled',
    sourceId: 'm1',
    proofClipId: null,
    createdAt: '2026-12-08T00:00:00.000Z',
    rarity: null,
  };
}

describe('podiumHeadline', () => {
  it('says who took it and by how much', () => {
    expect(
      podiumHeadline(
        board([
          ['Ada', 412],
          ['You', 388],
        ]),
      ),
    ).toEqual({
      title: 'Ada took it.',
      detail: 'By 24 push-ups.',
    });
    expect(
      podiumHeadline(
        board([
          ['You', 2],
          ['Ada', 1],
        ]),
      ),
    ).toEqual({
      title: 'You took it.',
      detail: 'By 1 push-up.',
    });
  });

  it('does not invent a gap for a level finish or a single scorer', () => {
    expect(
      podiumHeadline(
        board([
          ['Ada', 40],
          ['You', 40],
        ]),
      ).detail,
    ).toBe('Level on score, but there first.');
    expect(
      podiumHeadline(
        board([
          ['Ada', 40],
          ['You', 0],
        ]),
      ).detail,
    ).toBe('40 push-ups.');
  });
});

describe('placeHeadline', () => {
  it('names what you were chasing', () => {
    expect(
      placeHeadline(
        board([
          ['Ada', 412],
          ['You', 388],
          ['Tunde', 305],
        ]),
      ),
    ).toEqual({
      title: '24 off\nthe top.',
      detail: '388 push-ups in 7 days',
    });
    expect(
      placeHeadline(
        board([
          ['Ada', 412],
          ['Kemi', 340],
          ['Nurul', 271],
          ['You', 240],
        ]),
      ).title,
    ).toBe('31 off\n3rd place.');
  });

  it('reads right when you won, or finished level', () => {
    expect(
      placeHeadline(
        board([
          ['You', 412],
          ['Ada', 400],
        ]),
      ).title,
    ).toBe('Won it\nby 12.');
    expect(
      placeHeadline(
        board([
          ['You', 40],
          ['Ada', 40],
        ]),
      ).title,
    ).toBe('Won it.');
    expect(
      placeHeadline(
        board([
          ['Ada', 40],
          ['You', 40],
        ]),
      ).title,
    ).toBe('Level with\nthe top.');
  });

  it('counts a best set, a hold and a streak in their own way', () => {
    expect(
      placeHeadline(
        board(
          [
            ['Ada', 52],
            ['You', 47],
          ],
          { scoringMode: 'best_single' },
        ),
      ).detail,
    ).toBe('47 push-ups in one go');
    expect(
      placeHeadline(
        board(
          [
            ['Ada', 95],
            ['You', 80],
          ],
          { metric: 'plank', scoringMode: 'best_single' },
        ),
      ),
    ).toEqual({ title: '0:15 off\nthe top.', detail: '1:20 in one go' });
    expect(
      placeHeadline(
        board(
          [
            ['Ada', 7],
            ['You', 5],
          ],
          { scoringMode: 'days_completed' },
        ),
      ).detail,
    ).toBe('5 of 7 days');
  });
});

describe('neighbourGap', () => {
  it('says how far each side was from you', () => {
    const match = board([
      ['Ada', 412],
      ['You', 388],
      ['Tunde', 305],
    ]);
    const [ada, you, tunde] = match.standings;
    expect(neighbourGap(match, you!, ada!)).toBe('24 ahead');
    expect(neighbourGap(match, you!, tunde!)).toBe('83 behind');
    expect(neighbourGap(match, you!, { ...ada!, score: 388 })).toBe('Level');
  });
});

describe('badgeHeadline', () => {
  const won = board([
    ['You', 412],
    ['Ada', 400],
    ['Tunde', 305],
    ['Kemi', 9],
  ]);

  it('says how a badge was earned', () => {
    expect(badgeHeadline(won, [badge('champion')])).toEqual({
      title: 'Champion',
      detail: '412 push-ups in 7 days.\n12 ahead of Ada.',
    });
    expect(
      badgeHeadline(
        board([
          ['Ada', 412],
          ['You', 388],
        ]),
        [badge('iron_week')],
      ),
    ).toEqual({
      title: 'All in',
      detail: 'You played all 7 days\nand came 2nd with 388 push-ups.',
    });
  });

  it('hands two over together', () => {
    expect(badgeHeadline(won, [badge('champion'), badge('iron_week')])).toEqual({
      title: 'Champion\nand All in',
      detail: 'You won by 12 and played all 7 days.',
    });
  });
});
