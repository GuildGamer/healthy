import type { MatchBoard, MatchStanding } from '@product/client';
import { matchTimeLeft } from '@product/contract/match-board';
import { type GroupRules, notDoneYetLine } from './group-rule-copy';
import { displayNameFor } from './group-today';
import { BOARD_COPY } from './match-copy';
import { formatBoardScore, isHoldMetric } from './match-metric';

const PODIUM_PLACES = 3;

/** Who stands on the podium: the first three with a score. Nobody earns a step for joining. */
export function podiumStandings(standings: readonly MatchStanding[]): MatchStanding[] {
  return standings.filter((row) => !row.isPending && row.score > 0).slice(0, PODIUM_PLACES);
}

/** What it takes to lead, or how long you have left to hold it. */
export function boardLeadLine(
  match: Pick<MatchBoard, 'status' | 'standings' | 'endsAt'> & GroupRules,
  now: Date = new Date(),
): string | null {
  const [leader] = podiumStandings(match.standings);
  const you = match.standings.find((row) => row.isYou);
  if (match.status !== 'open' || !leader || !you) {
    return null;
  }

  if (leader.isYou) {
    return BOARD_COPY.holdTheTop(matchTimeLeft(match.endsAt, now).replace(/ left$/, ''));
  }

  if (match.scoringMode === 'best_single') {
    const { value } = formatBoardScore(match.scoringMode, match.metric, leader.score);
    return isHoldMetric(match.metric)
      ? BOARD_COPY.beatInOneHold(value)
      : BOARD_COPY.beatInOneSet(value);
  }

  // Level scores rank by who got there first, so leading takes one more.
  const { value, unit } = formatBoardScore(
    match.scoringMode,
    match.metric,
    leader.score - you.score + 1,
  );
  return BOARD_COPY.moreToLead(unit ? `${value} more ${unit}` : `${value} more`);
}

export type DuelStatus = { headline: string; detail: string | null };

/** With just two of you there is no list, so the page says where the duel stands. */
export function duelStatus(
  match: Pick<MatchBoard, 'status' | 'standings'> & GroupRules,
): DuelStatus | null {
  const [first, second] = match.standings;
  const isDuel = match.standings.length === 2 && podiumStandings(match.standings).length === 2;
  if (!isDuel || !first || !second) {
    return null;
  }

  const other = first.isYou ? second : first;
  const gap = formatBoardScore(match.scoringMode, match.metric, first.score - second.score).value;
  const isLevel = first.score === second.score;
  const isOtherIdle = match.status === 'open' && !other.doneToday;

  return {
    headline: isLevel
      ? BOARD_COPY.duelLevel
      : first.isYou
        ? BOARD_COPY.duelYouLead(gap)
        : BOARD_COPY.duelTheyLead(displayNameFor(first), gap),
    detail: isOtherIdle ? notDoneYetLine(match, other.displayName) : null,
  };
}
