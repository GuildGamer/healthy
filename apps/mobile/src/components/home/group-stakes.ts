import type { MatchListItem, MatchMetric, MatchScoringMode, MatchStanding } from '@product/client';
import { MATCH_METRIC_MEASURE } from '@product/contract/match-board';
import { dayProgress } from '@/components/matches/week-round';
import type { GroupRival, GroupStake } from './types/group-stakes';

const DAY_MS = 24 * 60 * 60 * 1000;

/** A gap this small is still a race you can settle with one set. */
const CLOSE_GAP_REPS = 10;
const CLOSE_GAP_WALK_MINUTES = 5;
const CLOSE_GAP_HOLD_SECONDS = 15;
const CLOSE_GAP_DAYS = 1;

/** Full standings when the API sent them; the short roster on older builds. */
export function standingsFor(match: Pick<MatchListItem, 'roster' | 'standings'>): MatchStanding[] {
  return match.standings ?? match.roster;
}

function playingRows(standings: readonly MatchStanding[]): MatchStanding[] {
  return standings.filter((standing) => !standing.isPending);
}

/**
 * The person just above you, or just below when you are first. Pending seats
 * are not in the race yet, so they are never the rival.
 */
export function rivalFor(standings: readonly MatchStanding[]): GroupRival | null {
  const playing = playingRows(standings);
  const youIndex = playing.findIndex((standing) => standing.isYou);
  const you = playing[youIndex];
  if (!you) {
    return null;
  }

  const rival = playing[youIndex - 1] ?? playing[youIndex + 1];
  if (!rival) {
    return null;
  }

  return { standing: rival, gap: rival.score - you.score };
}

function closeGapFor(scoringMode: MatchScoringMode, metric: MatchMetric): number {
  if (scoringMode === 'days_completed') {
    return CLOSE_GAP_DAYS;
  }

  if (metric === 'walk') {
    return CLOSE_GAP_WALK_MINUTES;
  }

  if (MATCH_METRIC_MEASURE[metric] === 'seconds') {
    return CLOSE_GAP_HOLD_SECONDS;
  }

  return CLOSE_GAP_REPS;
}

function endsWithinADay(endsAt: string, now: Date): boolean {
  const remaining = Date.parse(endsAt) - now.getTime();
  return remaining > 0 && remaining < DAY_MS;
}

/** The first accepted member who has not gone today, for a nudge from Home. */
export function nudgeTargetFor(match: MatchListItem): MatchStanding | null {
  return (
    standingsFor(match).find(
      (standing) => !standing.isYou && !standing.isPending && standing.doneToday !== true,
    ) ?? null
  );
}

/** In a week, today is settled by your own number rather than by anyone else. */
function weekStake(weekly: NonNullable<MatchListItem['weekly']>): GroupStake {
  const { kind } = dayProgress(weekly);
  if (kind === 'full') {
    return 'settled_today';
  }

  return kind === 'toTwo' ? 'close_behind' : 'not_started_today';
}

/** What this group asks of you today, from the board Home already has. */
export function groupStakeFor(match: MatchListItem, now: Date): GroupStake {
  const standings = standingsFor(match);
  const you = standings.find((standing) => standing.isYou);
  const rival = rivalFor(standings);

  if (match.weekly) {
    return weekStake(match.weekly);
  }

  if (!you || !rival) {
    return 'leading';
  }

  const rivalMovedAhead =
    match.lastMove?.displayName === rival.standing.displayName && rival.gap > 0;
  if (rivalMovedAhead) {
    return 'moved_ahead';
  }

  if (endsWithinADay(match.endsAt, now)) {
    return 'ends_today';
  }

  if (rival.gap === 0) {
    return 'tied';
  }

  if (rival.gap > 0 && rival.gap <= closeGapFor(match.scoringMode, match.metric)) {
    return 'close_behind';
  }

  if (rival.gap > 0) {
    return 'behind';
  }

  if (match.scoringMode === 'days_completed' && you.doneToday !== true) {
    return 'not_started_today';
  }

  if (you.doneToday === true) {
    return 'settled_today';
  }

  return 'leading';
}
