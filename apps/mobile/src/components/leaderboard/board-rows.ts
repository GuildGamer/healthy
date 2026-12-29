import type { LeaderboardEntry, ListLeaderboardOutput } from '@product/client';
import { ordinal } from '@/components/home/today-labels';
import { formatPoints } from '@/components/points';
import { BOARD_COPY, BOARD_LIST_END, BOARD_TOP_COUNT } from './constants/board';
import type { BoardRow, BoardStanding } from './types/board';

type BoardInput = Pick<
  ListLeaderboardOutput,
  'entries' | 'aroundCurrentUser' | 'currentUserRank' | 'currentUserPoints' | 'currentUserVisible'
>;

export function boardStanding(board: BoardInput, isHiddenInSettings: boolean): BoardStanding {
  if (isHiddenInSettings || !board.currentUserVisible) {
    return { kind: 'hidden' };
  }

  const rank = board.currentUserRank;
  if (rank === null) {
    return { kind: 'unranked' };
  }

  const ahead = board.aroundCurrentUser.find((entry) => entry.rank === rank - 1) ?? null;
  return { kind: 'ranked', rank, ahead, points: board.currentUserPoints };
}

function entryRows(entries: readonly LeaderboardEntry[]): BoardRow[] {
  return entries.map((entry) => ({ kind: 'entry', entry }));
}

/** The three on the podium. The list below never repeats them. */
export function boardPodium(board: BoardInput): LeaderboardEntry[] {
  return board.entries.slice(0, BOARD_TOP_COUNT);
}

/**
 * Fourth to tenth, then the people around you when you are further down. The
 * gap only shows when it really skips somebody.
 */
export function boardRows(board: BoardInput, standing: BoardStanding): BoardRow[] {
  const list = board.entries.slice(BOARD_TOP_COUNT, BOARD_LIST_END);
  if (standing.kind !== 'ranked') {
    return entryRows(list);
  }

  const lastRank = list.at(-1)?.rank ?? BOARD_TOP_COUNT;
  const around = board.aroundCurrentUser.filter((entry) => entry.rank > lastRank);
  const isSkipping = (around[0]?.rank ?? 0) > lastRank + 1;
  return [
    ...entryRows(list),
    ...(isSkipping ? [{ kind: 'gap', key: 'gap' } as const] : []),
    ...entryRows(around),
  ];
}

/** Ties keep their order, so passing someone takes one point more than they have. */
function pointsToPass(ahead: LeaderboardEntry, points: number): string {
  const gap = ahead.points - points + 1;
  return gap === 1 ? '1 point' : `${formatPoints(gap)} points`;
}

/** The line in your bar: "41 points to pass 13th". */
export function boardBarLine(standing: BoardStanding): string {
  if (standing.kind === 'hidden') {
    return BOARD_COPY.hiddenLine;
  }

  if (standing.kind === 'unranked') {
    return BOARD_COPY.joinLine;
  }

  return boardLinkMeta(standing);
}

export type BoardMove = { label: string; isUp: boolean };

/** How far today moved you, or nothing to say. */
export function boardMove(
  standing: BoardStanding,
  rankAtDayStart: number | null,
): BoardMove | null {
  if (standing.kind !== 'ranked' || rankAtDayStart === null || rankAtDayStart === standing.rank) {
    return null;
  }

  const places = Math.abs(rankAtDayStart - standing.rank);
  return rankAtDayStart > standing.rank
    ? { label: BOARD_COPY.upToday(places), isUp: true }
    : { label: BOARD_COPY.downToday(places), isUp: false };
}

/** The Leaderboard row on You: "41 points to pass 37th". */
export function boardLinkMeta(standing: BoardStanding): string {
  if (standing.kind === 'hidden') {
    return BOARD_COPY.hiddenMeta;
  }

  if (standing.kind === 'unranked') {
    return BOARD_COPY.unrankedMeta;
  }

  if (standing.rank === 1) {
    return BOARD_COPY.firstMeta;
  }

  if (!standing.ahead) {
    return `${BOARD_COPY.resets}.`;
  }

  return `${pointsToPass(standing.ahead, standing.points)} to pass ${ordinal(standing.rank - 1)}`;
}
