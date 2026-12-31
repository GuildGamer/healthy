import type { MatchBoard, MatchStanding } from '@product/client';

export type ResultStep = 'nobody' | 'podium' | 'place' | 'badge' | 'board';

/** Everyone with a score, in finishing order. */
export function finishers(standings: readonly MatchStanding[]): MatchStanding[] {
  return standings.filter((row) => !row.isPending && row.score > 0);
}

/**
 * The taps this person gets. Their own step needs a score, or a badge to hand
 * over. With two people the podium already shows everyone, so there is no
 * board to end on.
 */
export function resultSteps(board: Pick<MatchBoard, 'standings'>, hasBadge: boolean): ResultStep[] {
  const scored = finishers(board.standings);
  if (scored.length === 0) {
    return ['nobody'];
  }

  const steps: ResultStep[] = ['podium'];
  if (hasBadge) {
    steps.push('badge');
  } else if (scored.some((row) => row.isYou)) {
    steps.push('place');
  }

  if (board.standings.filter((row) => !row.isPending).length > 2) {
    steps.push('board');
  }
  return steps;
}
