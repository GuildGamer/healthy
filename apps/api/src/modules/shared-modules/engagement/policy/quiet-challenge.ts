import type { ChallengeFrequency } from '@product/db';

const DAY_MS = 24 * 60 * 60 * 1000;

/** How long an activity is left alone before its normal reminders stop. */
const QUIET_AFTER_DAYS: Record<ChallengeFrequency, number> = {
  daily: 14,
  weekly: 21,
  monthly: 62,
};

/** Weekly reminders run this long, counted from going quiet or from "Keep it". */
const WEEKLY_PHASE_DAYS = 28;
const WEEKLY_GAP_DAYS = 7;
const MONTHLY_GAP_DAYS = 30;

/** What an activity's reminders depend on. */
export type QuietFacts = {
  frequency: ChallengeFrequency;
  /** When it was last added. */
  enrolledAt: Date;
  /** The last time they did it, or null. */
  lastDoneAt: Date | null;
  askedAt: Date | null;
  remindedAt: Date | null;
  keptAt: Date | null;
  /** They are competing in this activity right now. */
  isInLiveContest: boolean;
  /** They moved recently, so it is this activity they left, not the app. */
  isActiveElsewhere: boolean;
};

export type QuietState = {
  /** Its normal reminders are off. */
  isQuiet: boolean;
  /** What is due now: the question, a slow reminder, or nothing. */
  due: 'ask' | 'remind' | null;
  /** Whole weeks since they did it, or since they added it. */
  idleWeeks: number;
  /** The last quiet push about it, for spacing them out. */
  lastPingAt: Date | null;
};

/**
 * Backs off an activity someone keeps skipping. After two weeks its normal
 * reminders stop and we ask once if they still want it. Then it comes up once
 * a week for four weeks, and after that once a month, asking again each time.
 * Doing it once puts everything back to normal.
 */
export function quietStateFor(facts: QuietFacts, now: Date): QuietState {
  const idleSince = later(facts.enrolledAt, facts.lastDoneAt);
  const idleDays = daysBetween(idleSince, now);
  const idleWeeks = Math.floor(idleDays / 7);
  const quietFrom = addDays(idleSince, QUIET_AFTER_DAYS[facts.frequency]);
  if (facts.isInLiveContest || now < quietFrom) {
    return { isQuiet: false, due: null, idleWeeks, lastPingAt: null };
  }

  // Anything from before they last did it belongs to an earlier quiet spell.
  const askedAt = since(facts.askedAt, idleSince);
  const remindedAt = since(facts.remindedAt, idleSince);
  const keptAt = since(facts.keptAt, idleSince);
  const lastPingAt = laterOrNull(askedAt, remindedAt);
  const phaseStart = later(quietFrom, keptAt);
  const isWeekly = daysBetween(phaseStart, now) <= WEEKLY_PHASE_DAYS;
  const gapDays = isWeekly ? WEEKLY_GAP_DAYS : MONTHLY_GAP_DAYS;
  const isFirst = lastPingAt === null;
  const isDue = isFirst || daysBetween(later(lastPingAt, keptAt), now) >= gapDays;
  if (!isDue) {
    return { isQuiet: true, due: null, idleWeeks, lastPingAt };
  }

  const shouldAsk = askedAt === null || !isWeekly;
  return {
    isQuiet: true,
    due: shouldAsk && facts.isActiveElsewhere ? 'ask' : 'remind',
    idleWeeks,
    lastPingAt,
  };
}

function since(at: Date | null, start: Date): Date | null {
  return at !== null && at >= start ? at : null;
}

function later(left: Date, right: Date | null): Date {
  return right !== null && right > left ? right : left;
}

function laterOrNull(left: Date | null, right: Date | null): Date | null {
  return left === null ? right : later(left, right);
}

function addDays(at: Date, days: number): Date {
  return new Date(at.getTime() + days * DAY_MS);
}

/** Whole days, rounded, so the same slot on another day is a whole number apart. */
function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}
