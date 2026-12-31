import type { MatchBoard, MatchListItem, MatchMetric, MatchStanding } from '@product/client';
import type { MatchWeekStanding } from '@product/contract/match-board';
import { ordinal } from '@/components/home/today-labels';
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

/** A contest's board with one week's scores where its totals would be. */
export type WeekBoard = MatchBoard & { weekInfo: WeekInfo };

/** The same people, faces and pins, in the week's own order. */
function inWeekOrder(
  standings: readonly MatchStanding[],
  week: readonly MatchWeekStanding[],
): MatchStanding[] {
  const people = new Map(standings.map((row) => [row.userId, row]));
  return week.flatMap(({ userId, rank, score }) => {
    const person = people.get(userId);
    return person ? [{ ...person, rank, score, bestCount: score }] : [];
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
    standings: inWeekOrder(match.standings, weekly.standings),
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
    standings: inWeekOrder(match.standings, lastWeek.standings),
    honors: lastWeek.honors,
    winnerUserId: lastWeek.standings[0]?.userId ?? null,
    canSaveCrew: false,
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
export function weekListItem(match: MatchListItem): MatchListItem {
  const { weekly } = match;
  if (match.status !== 'open' || !weekly) {
    return match;
  }

  const standings = inWeekOrder(match.standings ?? match.roster, weekly.standings);
  return { ...match, endsAt: weekly.endsAt, standings, roster: standings };
}

export function isWeekBoard(board: object): board is WeekBoard {
  return 'weekInfo' in board;
}

/** Where a week's race leaves you in the whole contest: "3rd overall · 904 push-ups". */
export function overallLine(match: MatchListItem): string | null {
  const you = (match.standings ?? match.roster).find((row) => row.isYou);
  if (match.status !== 'open' || !match.weekly || !you || you.score === 0) {
    return null;
  }

  return WEEK_COPY.overall(ordinal(you.rank), amountText(match.metric, you.score));
}

/** What is left of your number today, counting work still waiting to sync. Null when there is none yet. */
function leftToday(weekly: Weekly, waiting: number): number | null {
  return weekly.yourTarget === null
    ? null
    : Math.max(weekly.yourTarget - weekly.yourToday - waiting, 0);
}

/** Holds are read as time, everything else as a bare count. */
function leftValue(metric: MatchMetric, left: number): string {
  return metric === 'plank' ? amountText(metric, left) : String(left);
}

/** Over the board's button: what today still asks of you. A nudge, never a score. */
export function dockLine(metric: MatchMetric, weekly: Weekly, waiting = 0): string | null {
  const left = leftToday(weekly, waiting);
  if (left === null) {
    return null;
  }

  return left === 0 ? WEEK_COPY.numberHit : WEEK_COPY.moreForNumber(moreText(metric, left));
}

/** After a set: whether it got you there. */
export function afterSetLine(metric: MatchMetric, weekly: Weekly, waiting = 0): string | null {
  const left = leftToday(weekly, waiting);
  if (left === null) {
    return null;
  }

  return left === 0 ? `${WEEK_COPY.numberHit}.` : WEEK_COPY.moreAfterSet(leftValue(metric, left));
}

/** "8 more push-ups", "0:20 more". */
function moreText(metric: MatchMetric, left: number): string {
  const [value, ...unit] = amountText(metric, left).split(' ');
  return [value, 'more', ...unit].join(' ');
}
