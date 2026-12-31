import type { MatchBoard, MatchListItem, MatchStanding } from '@product/client';
import { placeHeadline, podiumHeadline, podiumScore, resultEyebrow } from './result/result-lines';
import { resultShareCards } from './share-cards/result-share-cards';
import {
  afterSetLine,
  closedWeekBoard,
  dockLine,
  homeLine,
  liveWeekBoard,
  weekListItem,
  type WeekBoard,
} from './week-round';

const person = (userId: string, score: number, rank: number): MatchStanding => ({
  userId,
  displayName: userId,
  image: null,
  rank,
  score,
  bestCount: score,
  isYou: userId === 'You',
  isHost: false,
  isPending: false,
});

const weekly = {
  week: 3,
  weekCount: 4,
  endsAt: '2026-12-22T00:00:00.000Z',
  yourTarget: 30,
  yourStretch: 38,
  yourToday: 22,
  standings: [
    { userId: 'You', rank: 1, points: 3 },
    { userId: 'Star', rank: 2, points: 2 },
    { userId: 'Ada', rank: 3, points: 0 },
  ],
  lastWeek: {
    week: 2,
    standings: [
      { userId: 'Ada', rank: 1, points: 11 },
      { userId: 'You', rank: 2, points: 10 },
      { userId: 'Star', rank: 3, points: 8 },
    ],
    honors: [
      {
        kind: 'comeback' as const,
        userId: 'You',
        displayName: 'You',
        title: 'Comeback King!',
        proof: '3rd → 2nd',
        shareText: 'x',
        palette: 'comeback',
      },
    ],
  },
};

const match: MatchBoard = {
  id: 'm1',
  token: 't',
  inviteUrl: 'https://x.co/t',
  hostTitle: 'Office push-ups',
  metric: 'pushups',
  scoringMode: 'cumulative_total',
  dailyScope: 'any_challenge',
  startsAt: '2026-12-01T00:00:00.000Z',
  endsAt: '2026-12-31T00:00:00.000Z',
  status: 'open',
  participantCount: 3,
  participantCap: 25,
  yourScore: 900,
  yourBestCount: 900,
  winnerUserId: null,
  canSaveCrew: false,
  standings: [person('Star', 5940, 1), person('Ada', 1204, 2), person('You', 900, 3)],
  weekly,
};

const closed = () => closedWeekBoard(match) as WeekBoard;

describe('the live week', () => {
  it('ranks by this week’s points and leaves the contest’s totals alone', () => {
    const board = liveWeekBoard(match);
    expect(board?.standings.map((row) => [row.userId, row.score, row.rank])).toEqual([
      ['You', 3, 1],
      ['Star', 2, 2],
      ['Ada', 0, 3],
    ]);
    expect(board?.endsAt).toBe(weekly.endsAt);
    expect(match.standings[0]?.score).toBe(5940);
  });

  it('is absent once the contest ends, so the final result is the total', () => {
    expect(liveWeekBoard({ ...match, status: 'completed' })).toBeNull();
    expect(closedWeekBoard({ ...match, status: 'completed' })).toBeNull();
    expect(liveWeekBoard({ ...match, weekly: null })).toBeNull();
  });

  it('gives Home the same race', () => {
    const item: MatchListItem = {
      ...match,
      title: 'x',
      yourRank: 3,
      lastMove: null,
      roster: match.standings,
    };
    expect(weekListItem(item).standings?.[0]).toMatchObject({ userId: 'You', score: 3 });
  });
});

describe('your number', () => {
  const at = (yourToday: number) => ({ ...weekly, yourToday });

  it('says what today still asks of you', () => {
    expect(dockLine('pushups', at(22))).toBe('8 more push-ups for today’s point');
    expect(homeLine('pushups', at(22))).toBe('8 push-ups from today’s point.');
    expect(afterSetLine('pushups', at(22))).toBe('8 more for today’s point.');
    expect(afterSetLine('pushups', at(31))).toBe('Point in. 7 more for two.');
    expect(afterSetLine('pushups', at(400))).toBe('Both points in for today.');
  });

  it('counts reps still waiting to sync', () => {
    expect(dockLine('pushups', at(22), 9)).toBe('Point in. 7 more for two.');
  });

  it('reads holds as time and one rep as one', () => {
    expect(dockLine('plank', at(10))).toBe('0:20 more for today’s point');
    expect(dockLine('pushups', at(29))).toBe('1 more push-up for today’s point');
  });

  it('asks a newcomer for a first set, then stops at one point', () => {
    const fresh = { ...weekly, yourTarget: null, yourStretch: null };
    expect(dockLine('pushups', { ...fresh, yourToday: 0 })).toBe(
      'Your first set gets today’s point',
    );
    expect(afterSetLine('pushups', { ...fresh, yourToday: 5 })).toBe('Point in for today.');
  });
});

describe('the week’s summary', () => {
  it('uses the ending’s words for a week', () => {
    expect(resultEyebrow(closed())).toBe('Office push-ups · Week 2 of 4');
    expect(podiumHeadline(closed())).toEqual({ title: 'Ada took\nweek 2.', detail: 'By 1 point.' });
    expect(placeHeadline(closed())).toEqual({
      title: '1 point\noff.',
      detail: '10 points this week',
    });
    expect(podiumScore(closed(), 11)).toBe('11 points');
    expect(closed().weekInfo.nextTarget).toBe('30');
  });

  it('says you took it when you did', () => {
    const won = closedWeekBoard({
      ...match,
      weekly: {
        ...weekly,
        lastWeek: {
          ...weekly.lastWeek,
          standings: [
            { userId: 'You', rank: 1, points: 11 },
            { userId: 'Ada', rank: 2, points: 10 },
          ],
        },
      },
    }) as WeekBoard;
    expect(podiumHeadline(won).title).toBe('You took\nweek 2.');
    expect(placeHeadline(won)).toEqual({
      title: 'You took\nweek 2.',
      detail: '11 points out of 14',
    });
    expect(resultShareCards(won, []).at(-1)?.caption).toBe(
      'I won week 2 of a 30-day push-up group on Beatset.',
    );
  });

  it('shares accolades and your place, and offers no crew to save', () => {
    expect(resultShareCards(closed(), []).map((card) => card.kind)).toEqual(['accolade', 'place']);
    expect(closed().canSaveCrew).toBe(false);
  });
});

describe('the end of the contest', () => {
  it('goes to the highest total, exact on screen and short on a card', () => {
    const done = { ...match, status: 'completed' as const, winnerUserId: 'Star' };
    expect(podiumHeadline(done)).toEqual({ title: 'Star took it.', detail: 'By 4736 push-ups.' });
    const asStar = {
      ...done,
      standings: done.standings.map((row) => ({ ...row, isYou: row.userId === 'Star' })),
    };
    expect(placeHeadline(asStar).detail).toBe('5940 push-ups in 30 days');
    expect(placeHeadline({ ...asStar, isCompact: true })).toEqual({
      title: 'Won it\nby 4.7k.',
      detail: '5.9k push-ups in 30 days',
    });
  });
});
