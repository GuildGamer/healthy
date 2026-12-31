import type { MatchBoard, MatchListItem, MatchMetric, MatchStanding } from '@product/client';
import { MATCH_DAY_POINTS_MAX, type MatchWeekStanding } from '@product/contract/match-board';
import { WEEK_COPY } from './match-copy';
import { amountText } from './match-metric';

type Weekly = NonNullable<MatchBoard['weekly']>;

export type WeekInfo = {
  /** The week on screen, counted from 1. */
  week: number;
  weekCount: number;
  /** Your number for the week after a closed one, in words. Null when there is none yet. */
  nextTarget: string | null;
};

/** A contest's board with one week's points where its totals would be. */
export type WeekBoard = MatchBoard & { countsPoints: true; weekInfo: WeekInfo };

/** The same people, faces and pins, in the week's own order. */
function onPoints(
  standings: readonly MatchStanding[],
  week: readonly MatchWeekStanding[],
): MatchStanding[] {
  const people = new Map(standings.map((row) => [row.userId, row]));
  return week.flatMap(({ userId, rank, points }) => {
    const person = people.get(userId);
    return person ? [{ ...person, rank, score: points, bestCount: points }] : [];
  });
}

/** The live board as a race for this week. The contest's own totals stay on `match`. */
export function liveWeekBoard(match: MatchBoard): WeekBoard | null {
  const { weekly } = match;
  if (match.status !== 'open' || !weekly) {
    return null;
  }

  return {
    ...match,
    endsAt: weekly.endsAt,
    standings: onPoints(match.standings, weekly.standings),
    countsPoints: true,
    weekInfo: { week: weekly.week, weekCount: weekly.weekCount, nextTarget: null },
  };
}

/** The week that just closed, shaped so the ending can play it. */
export function closedWeekBoard(match: MatchBoard): WeekBoard | null {
  const { weekly } = match;
  if (match.status !== 'open' || !weekly?.lastWeek) {
    return null;
  }

  const { lastWeek } = weekly;
  return {
    ...match,
    standings: onPoints(match.standings, lastWeek.standings),
    honors: lastWeek.honors,
    winnerUserId: lastWeek.standings[0]?.userId ?? null,
    canSaveCrew: false,
    countsPoints: true,
    weekInfo: {
      week: lastWeek.week,
      weekCount: weekly.weekCount,
      nextTarget: weekly.yourTarget === null ? null : targetText(match.metric, weekly.yourTarget),
    },
  };
}

/** "30", "0:54", "20 minutes". Reps need no word beside the contest's own name. */
function targetText(metric: MatchMetric, target: number): string {
  return metric === 'walk' ? amountText(metric, target) : leftValue(metric, target);
}

/** A Home card's group as this week's race, or untouched when it has no weeks. */
export function weekListItem(match: MatchListItem): MatchListItem & { countsPoints?: boolean } {
  const { weekly } = match;
  if (match.status !== 'open' || !weekly) {
    return match;
  }

  const standings = onPoints(match.standings ?? match.roster, weekly.standings);
  return { ...match, endsAt: weekly.endsAt, standings, roster: standings, countsPoints: true };
}

export function isWeekBoard(board: object): board is WeekBoard {
  return 'weekInfo' in board;
}

export const WEEK_MAX_POINTS = 7 * MATCH_DAY_POINTS_MAX;

export type DayProgress =
  /** No active day to work a number out from, so showing up is the point. */
  | { kind: 'first' }
  | { kind: 'toOne'; left: number }
  | { kind: 'toTwo'; left: number }
  | { kind: 'full' };

/** How today stands against your number, counting reps still waiting to sync. */
export function dayProgress(weekly: Weekly, waiting = 0): DayProgress {
  const today = weekly.yourToday + waiting;
  const { yourTarget, yourStretch } = weekly;
  if (yourTarget === null || yourStretch === null) {
    return today > 0 ? { kind: 'full' } : { kind: 'first' };
  }

  if (today < yourTarget) {
    return { kind: 'toOne', left: yourTarget - today };
  }

  return today < yourStretch ? { kind: 'toTwo', left: yourStretch - today } : { kind: 'full' };
}

/** Holds are read as time, everything else as a bare count. */
function leftValue(metric: MatchMetric, left: number): string {
  return metric === 'plank' ? amountText(metric, left) : String(left);
}

/** Over the board's button: what today still asks of you. */
export function dockLine(metric: MatchMetric, weekly: Weekly, waiting = 0): string {
  const progress = dayProgress(weekly, waiting);
  switch (progress.kind) {
    case 'first':
      return WEEK_COPY.firstSet;
    case 'toOne':
      return WEEK_COPY.moreForPoint(moreText(metric, progress.left));
    case 'toTwo':
      return WEEK_COPY.pointIn(leftValue(metric, progress.left));
    case 'full':
      return fullLine(weekly);
  }
}

/** After a set: whether it got you there. */
export function afterSetLine(metric: MatchMetric, weekly: Weekly, waiting = 0): string {
  const progress = dayProgress(weekly, waiting);
  return progress.kind === 'toOne'
    ? WEEK_COPY.moreForPointShort(leftValue(metric, progress.left))
    : dockLine(metric, weekly, waiting);
}

/** The Home card's headline. */
export function homeLine(metric: MatchMetric, weekly: Weekly): string {
  const progress = dayProgress(weekly);
  return progress.kind === 'toOne'
    ? WEEK_COPY.fromPoint(amountText(metric, progress.left))
    : dockLine(metric, weekly);
}

/** A newcomer's day is worth one point, because there is no number to go past yet. */
function fullLine(weekly: Weekly): string {
  return weekly.yourTarget === null ? WEEK_COPY.onePointIn : WEEK_COPY.bothIn;
}

/** "8 more push-ups", "0:20 more". */
function moreText(metric: MatchMetric, left: number): string {
  const [value, ...unit] = amountText(metric, left).split(' ');
  return [value, 'more', ...unit].join(' ');
}
