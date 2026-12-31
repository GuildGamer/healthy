import type { MatchBoard, MatchStanding } from '@product/client';
import type { BadgePendingEvent } from '@product/contract';
import { ordinal } from '@/components/home/today-labels';
import { contestDays } from '../group-rerun';
import { groupTitle } from '../group-today';
import { RESULT_COPY } from '../match-copy';
import { formatBoardScore } from '../match-metric';
import { finishers } from './result-plan';

type ScoredBoard = Pick<
  MatchBoard,
  'metric' | 'scoringMode' | 'dailyScope' | 'standings' | 'startsAt' | 'endsAt' | 'hostTitle'
>;

export type ResultHeadline = { title: string; detail: string };

function scoreText(board: ScoredBoard, score: number): string {
  const { value, unit } = formatBoardScore(board.scoringMode, board.metric, score);
  return unit ? `${value} ${unit}` : value;
}

function scoreValue(board: ScoredBoard, score: number): string {
  return formatBoardScore(board.scoringMode, board.metric, score).value;
}

function daysText(board: ScoredBoard): string {
  const days = contestDays(board);
  return days === 1 ? '1 day' : `${days} days`;
}

/** "Office push-ups · 7 days" */
export function resultEyebrow(board: ScoredBoard): string {
  return `${groupTitle(board.standings, board)} · ${daysText(board)}`;
}

/** "Ada took it." and by how much. */
export function podiumHeadline(board: ScoredBoard): ResultHeadline {
  const [first, second] = finishers(board.standings);
  if (!first) {
    return { title: RESULT_COPY.nobodyWon, detail: RESULT_COPY.nobodyDetail };
  }

  const title = first.isYou ? RESULT_COPY.youTook : RESULT_COPY.theyTook(first.displayName);
  if (!second) {
    return { title, detail: RESULT_COPY.withScore(scoreText(board, first.score)) };
  }

  const gap = first.score - second.score;
  return {
    title,
    detail: gap === 0 ? RESULT_COPY.levelButFirst : RESULT_COPY.byGap(scoreText(board, gap)),
  };
}

/** What you did, in the way this contest counts it. */
function yourScoreLine(board: ScoredBoard, you: MatchStanding): string {
  const score = scoreText(board, you.score);
  if (board.scoringMode === 'best_single') {
    return RESULT_COPY.inOneGo(score);
  }

  if (board.scoringMode === 'days_completed') {
    return RESULT_COPY.daysOf(you.score, contestDays(board));
  }

  return RESULT_COPY.inDays(score, daysText(board));
}

/** Your step names what you were chasing, never a consolation. Two short lines. */
export function placeHeadline(board: ScoredBoard): ResultHeadline {
  const scored = finishers(board.standings);
  const index = scored.findIndex((row) => row.isYou);
  const you = scored[index];
  if (!you) {
    return { title: '', detail: '' };
  }

  const detail = yourScoreLine(board, you);
  const ahead = scored[index - 1];
  if (!ahead) {
    const next = scored[index + 1];
    const gap = next ? you.score - next.score : 0;
    return {
      title: gap > 0 ? RESULT_COPY.wonBy(scoreValue(board, gap)) : RESULT_COPY.wonIt,
      detail,
    };
  }

  const gap = ahead.score - you.score;
  const target = index === 1 ? RESULT_COPY.theTop : RESULT_COPY.placeTarget(ordinal(ahead.rank));
  return {
    title:
      gap > 0
        ? RESULT_COPY.offTarget(scoreValue(board, gap), target)
        : RESULT_COPY.levelWithTarget(target),
    detail,
  };
}

/** Under a neighbour's name: how far they were from you. */
export function neighbourGap(
  board: ScoredBoard,
  you: MatchStanding,
  neighbour: MatchStanding,
): string {
  const gap = Math.abs(neighbour.score - you.score);
  if (gap === 0) {
    return RESULT_COPY.level;
  }

  const value = scoreValue(board, gap);
  return neighbour.score > you.score ? RESULT_COPY.ahead(value) : RESULT_COPY.behind(value);
}

/** The badge's own page says how you earned it, and where you finished. */
export function badgeHeadline(
  board: ScoredBoard,
  events: readonly BadgePendingEvent[],
): ResultHeadline {
  const scored = finishers(board.standings);
  const you = scored.find((row) => row.isYou);
  const [first, second] = events;
  const next = scored[1];
  const isWinner = you !== undefined && scored[0] === you;
  const gap = isWinner && next ? you.score - next.score : 0;

  if (first && second) {
    return {
      title: RESULT_COPY.badgePair(first.badge.name, second.badge.name),
      detail:
        gap > 0
          ? RESULT_COPY.wonByEveryDay(scoreValue(board, gap), daysText(board))
          : RESULT_COPY.wonEveryDay(daysText(board)),
    };
  }

  const title = first?.badge.name ?? '';
  if (!you) {
    return { title, detail: '' };
  }

  if (first?.badgeId === 'iron_week') {
    return {
      title,
      detail: RESULT_COPY.everyDay(daysText(board), ordinal(you.rank), scoreText(board, you.score)),
    };
  }

  const line = `${yourScoreLine(board, you)}.`;
  return {
    title,
    detail:
      gap > 0 && next
        ? `${line}\n${RESULT_COPY.aheadOf(scoreValue(board, gap), next.displayName)}`
        : line,
  };
}
