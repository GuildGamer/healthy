import type { MatchBoard } from '@product/client';
import { RESULT_COPY } from '../match-copy';
import { matchActivity } from '../match-metric';
import { finishers } from '../result/result-plan';

/** What the contest was. A group without a name of its own is never named after the others in it. */
export function cardLabel(
  board: Pick<MatchBoard, 'hostTitle' | 'scoringMode' | 'metric' | 'dailyScope' | 'standings'>,
): string {
  const named = board.hostTitle?.trim();
  if (named) {
    return named;
  }

  const { label } = matchActivity(board.scoringMode, board.metric, board.dailyScope);
  return finishers(board.standings).length === 2 ? RESULT_COPY.justUsTwo(label) : label;
}
