import type { LeaderboardEntry, ListLeaderboardOutput } from '@product/client';
import {
  boardBarLine,
  boardLinkMeta,
  boardMove,
  boardPodium,
  boardRows,
  boardStanding,
} from './board-rows';

function entry(rank: number, points: number, isCurrentUser = false): LeaderboardEntry {
  return { rank, displayName: `Member ${rank}`, points, isCurrentUser };
}

const TOP = Array.from({ length: 10 }, (_, index) => entry(index + 1, 6000 - index * 100));

function board(overrides: Partial<ListLeaderboardOutput>): ListLeaderboardOutput {
  return {
    weekStart: '2026-10-19',
    period: 'week',
    periodStart: '2026-10-19',
    entries: TOP,
    currentUserRank: null,
    currentUserRankAtDayStart: null,
    currentUserPoints: 0,
    currentUserVisible: true,
    aroundCurrentUser: [],
    ...overrides,
  };
}

function labels(rows: ReturnType<typeof boardRows>): string[] {
  return rows.map((row) => (row.kind === 'gap' ? '···' : String(row.entry.rank)));
}

describe('board rows', () => {
  it('lists fourth to tenth, a gap, then two either side of you', () => {
    const around = [
      entry(36, 1820),
      entry(37, 1790),
      entry(38, 1750, true),
      entry(39, 1700),
      entry(40, 1680),
    ];
    const ranked = board({
      currentUserRank: 38,
      currentUserPoints: 1750,
      aroundCurrentUser: around,
    });
    const standing = boardStanding(ranked, false);

    expect(labels(boardRows(ranked, standing))).toEqual([
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
      '···',
      '36',
      '37',
      '38',
      '39',
      '40',
    ]);
    expect(boardPodium(ranked).map((row) => row.rank)).toEqual([1, 2, 3]);
    expect(boardBarLine(standing)).toBe('41 points to pass 37th');
    expect(boardLinkMeta(standing)).toBe('41 points to pass 37th');
  });

  it('drops the gap when nobody is skipped, and never lists anyone twice', () => {
    const around = [9, 10, 11, 12, 13].map((rank) => entry(rank, 6100 - rank * 100, rank === 11));
    const justBelow = board({
      currentUserRank: 11,
      currentUserPoints: 5000,
      aroundCurrentUser: around,
    });

    expect(labels(boardRows(justBelow, boardStanding(justBelow, false)))).toEqual([
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
      '11',
      '12',
      '13',
    ]);
  });

  it('says how far today moved you, and nothing when it did not', () => {
    const ranked = boardStanding(board({ currentUserRank: 14, currentUserPoints: 512 }), false);

    expect(boardMove(ranked, 17)).toEqual({ label: 'Up 3 today', isUp: true });
    expect(boardMove(ranked, 12)).toEqual({ label: 'Down 2 today', isUp: false });
    expect(boardMove(ranked, 14)).toBeNull();
    expect(boardMove(ranked, null)).toBeNull();
  });

  it('says what earns a place before the first challenge', () => {
    const unranked = board({});
    const standing = boardStanding(unranked, false);

    expect(boardBarLine(standing)).toBe('Finish one challenge to join this week’s board.');
    expect(labels(boardRows(unranked, standing))).toEqual(['4', '5', '6', '7', '8', '9', '10']);
  });

  it('says plainly when you are hidden, from settings or from the board', () => {
    const line = 'Nobody sees your name or points. They still count for you.';
    expect(boardBarLine(boardStanding(board({ currentUserVisible: false }), false))).toBe(line);
    expect(boardBarLine(boardStanding(board({}), true))).toBe(line);
  });

  it('says one point when you are level with the next place', () => {
    const around = [entry(4, 500), entry(5, 500, true)];
    const tied = board({ currentUserRank: 5, currentUserPoints: 500, aroundCurrentUser: around });

    expect(boardLinkMeta(boardStanding(tied, false))).toBe('1 point to pass 4th');
  });
});
