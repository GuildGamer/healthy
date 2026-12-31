import {
  MATCH_WEEKLY_MIN_DAYS,
  type MatchHonor,
  type MatchWeekly,
  type MatchWeekPodiums,
  type MatchWeekStanding,
} from '@product/contract';
import { dayKeyFor, instantOnLocalDay, shiftDayKey } from '../../../shared/utils/day-key.js';
import {
  TARGET_HISTORY_DAYS,
  TARGET_MAX_WEEKLY_DROP,
  TARGET_MIN_ACTIVE_DAYS,
  TARGET_SHARE_OF_USUAL,
  WEEK_PODIUM_PLACES,
} from './constants/weekly-rounds.js';
import { computeMatchHonors, type HonorAttempt } from './match-honors.js';
import {
  computeStandings,
  type MatchScoringRules,
  type StandingEvent,
  type StandingParticipant,
  type StandingsResult,
} from './match-standings.js';
import { startOfNextLocalDay } from './match-window.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS_PER_WEEK = 7;

export type WeeklyContest = {
  rules: MatchScoringRules;
  startsAt: Date;
  endsAt: Date;
  timeZone: string;
};

export type WeekPodiumsInput = WeeklyContest & {
  participants: StandingParticipant[];
  /** The contest's own scoring events. */
  events: StandingEvent[];
};

export type WeeklyRoundsInput = WeekPodiumsInput & {
  /** The viewer's same activity from before the contest began, for a first number. */
  history: StandingEvent[];
  attempts: HonorAttempt[];
  acceptedAtByUser: ReadonlyMap<string, Date>;
  viewerId: string;
  now: Date;
};

type DayTotals = ReadonlyMap<string, number>;
type Week = { number: number; startsAt: Date; endsAt: Date; dayKeys: string[] };

/**
 * Whole weeks in the contest, or null when it is not played in weeks. Days
 * left over stay in the last week rather than making a stub of their own.
 */
export function weekCountFor(
  contest: Pick<WeeklyContest, 'rules' | 'startsAt' | 'endsAt'>,
): number | null {
  const days = Math.round((contest.endsAt.getTime() - contest.startsAt.getTime()) / DAY_MS);
  if (contest.rules.scoringMode !== 'cumulative_total' || days < MATCH_WEEKLY_MIN_DAYS) {
    return null;
  }

  return Math.floor(days / DAYS_PER_WEEK);
}

/** Midnight opening `dayKey` in the contest's zone. */
function startOfLocalDay(timeZone: string, dayKey: string): Date {
  const dayBefore = instantOnLocalDay(shiftDayKey(dayKey, -1), timeZone);
  return dayBefore ? startOfNextLocalDay(timeZone, dayBefore) : new Date(`${dayKey}T00:00:00.000Z`);
}

export function weeksFor(contest: WeeklyContest): Week[] {
  const count = weekCountFor(contest);
  if (count === null) {
    return [];
  }

  const firstKey = dayKeyFor(contest.timeZone, contest.startsAt);
  const lastKey = dayKeyFor(contest.timeZone, new Date(contest.endsAt.getTime() - 1));

  return Array.from({ length: count }, (_, index) => {
    const isLast = index === count - 1;
    const openKey = shiftDayKey(firstKey, index * DAYS_PER_WEEK);
    const nextKey = shiftDayKey(openKey, DAYS_PER_WEEK);
    const closeKey = isLast ? lastKey : shiftDayKey(nextKey, -1);
    const dayKeys: string[] = [];
    for (let dayKey = openKey; dayKey <= closeKey; dayKey = shiftDayKey(dayKey, 1)) {
      dayKeys.push(dayKey);
    }

    return {
      number: index + 1,
      startsAt: index === 0 ? contest.startsAt : startOfLocalDay(contest.timeZone, openKey),
      endsAt: isLast ? contest.endsAt : startOfLocalDay(contest.timeZone, nextKey),
      dayKeys,
    };
  });
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? 0;
  return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? upper) + upper) / 2;
}

function dayTotalsByUser(events: readonly StandingEvent[]): Map<string, Map<string, number>> {
  const byUser = new Map<string, Map<string, number>>();
  for (const event of events) {
    const days = byUser.get(event.userId) ?? new Map<string, number>();
    days.set(event.dayKey, (days.get(event.dayKey) ?? 0) + event.count);
    byUser.set(event.userId, days);
  }
  return byUser;
}

/** Totals of the active days in the `days` before `beforeKey`. Rest days say nothing. */
function activeTotals(totals: DayTotals, beforeKey: string, days: number): number[] {
  const fromKey = shiftDayKey(beforeKey, -days);
  return [...totals].flatMap(([dayKey, total]) =>
    dayKey >= fromKey && dayKey < beforeKey && total > 0 ? [total] : [],
  );
}

/**
 * What one member usually does on an active day, less a little. The latest
 * week can raise it on its own, so a quiet month before a contest stops
 * paying after one week.
 */
function usualTarget(totals: DayTotals, beforeKey: string): number | null {
  const recent = activeTotals(totals, beforeKey, TARGET_HISTORY_DAYS);
  if (recent.length === 0) {
    return null;
  }

  const lastWeek = activeTotals(totals, beforeKey, DAYS_PER_WEEK);
  const usual = Math.max(
    median(recent),
    lastWeek.length >= TARGET_MIN_ACTIVE_DAYS ? median(lastWeek) : 0,
  );
  return Math.max(1, Math.round(usual * TARGET_SHARE_OF_USUAL));
}

/**
 * One member's number for each contest day. It holds still for a week once
 * there are enough active days behind it; until then it learns daily. Null
 * means no active day yet, so there is nothing to work one out from.
 */
export function targetsByDay(
  totals: DayTotals,
  weeks: readonly Pick<Week, 'dayKeys'>[],
): Map<string, number | null> {
  const targets = new Map<string, number | null>();
  let previous: number | null = null;

  for (const week of weeks) {
    const openKey = week.dayKeys[0];
    if (!openKey) {
      continue;
    }

    const isSettled =
      activeTotals(totals, openKey, TARGET_HISTORY_DAYS).length >= TARGET_MIN_ACTIVE_DAYS;
    const floor: number =
      previous === null ? 0 : Math.round(previous * (1 - TARGET_MAX_WEEKLY_DROP));
    let latest: number | null = null;

    for (const dayKey of week.dayKeys) {
      const usual = usualTarget(totals, isSettled ? openKey : dayKey);
      latest = usual === null ? null : Math.max(usual, floor);
      targets.set(dayKey, latest);
    }

    previous = latest;
  }

  return targets;
}

function inWeek<T extends StandingEvent>(events: readonly T[], week: Week): T[] {
  const days = new Set(week.dayKeys);
  return events.filter((event) => days.has(event.dayKey));
}

function weekStandings(result: StandingsResult): MatchWeekStanding[] {
  return result.standings.map((row) => ({
    userId: row.userId,
    rank: row.rank,
    score: row.score,
  }));
}

/** Side titles for a week. The crown and the full week belong to the end of the contest. */
function weekHonors(input: WeeklyRoundsInput, week: Week): MatchHonor[] {
  return computeMatchHonors({
    participants: input.participants,
    startsAt: week.startsAt,
    endsAt: week.endsAt,
    acceptedAtByUser: input.acceptedAtByUser,
    events: inWeek(input.events, week),
    attempts: inWeek(input.attempts, week),
    rules: input.rules,
  }).filter((honor) =>
    ['comeback', 'best_set', 'fastest_set', 'biggest_day', 'first_score'].includes(honor.kind),
  );
}

/** The live week and the one before it, or null when the contest has no weeks. */
export function weeklyRoundsFor(input: WeeklyRoundsInput): MatchWeekly | null {
  const weeks = weeksFor(input);
  const current =
    weeks.find((week) => input.now.getTime() < week.endsAt.getTime()) ?? weeks[weeks.length - 1];
  if (!current) {
    return null;
  }

  const totalsByUser = dayTotalsByUser([...input.history, ...input.events]);
  const standingsFor = (week: Week) =>
    computeStandings(input.participants, inWeek(input.events, week), input.rules);

  const todayKey = dayKeyFor(input.timeZone, input.now);
  const yourTotals: DayTotals = totalsByUser.get(input.viewerId) ?? new Map<string, number>();

  const previous = weeks[current.number - 2];
  const previousResult = previous ? standingsFor(previous) : null;

  return {
    week: current.number,
    weekCount: weeks.length,
    endsAt: current.endsAt.toISOString(),
    yourTarget: targetsByDay(yourTotals, weeks).get(todayKey) ?? null,
    yourToday: yourTotals.get(todayKey) ?? 0,
    standings: weekStandings(standingsFor(current)),
    lastWeek:
      previous && previousResult?.winnerUserId
        ? {
            week: previous.number,
            standings: weekStandings(previousResult),
            honors: weekHonors(input, previous),
          }
        : null,
  };
}

/**
 * Everyone who stood in the top three of a week, level scores sharing a place.
 * Coming last is not a podium, so between two people only a win is listed.
 */
export function weekPodiumsFor(input: WeekPodiumsInput): MatchWeekPodiums | null {
  const weeks = weeksFor(input);
  if (weeks.length === 0) {
    return null;
  }

  const playing = input.participants.filter((person) => !person.isPending);

  return {
    weekCount: weeks.length,
    places: weeks.flatMap((week) => {
      const standings = weekStandings(
        computeStandings(playing, inWeek(input.events, week), input.rules),
      );
      const fewest = Math.min(...standings.map((row) => row.score));
      return standings
        .filter(
          (row) =>
            row.score > 0 &&
            row.rank <= WEEK_PODIUM_PLACES &&
            (row.rank === 1 || row.score > fewest),
        )
        .map((row) => ({ ...row, week: week.number }));
    }),
  };
}
