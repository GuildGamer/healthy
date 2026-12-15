import {
  STREAK_AT_RISK_FROM_MINUTE,
  STREAK_AT_RISK_MIN_DAYS,
} from '../constants/streak-at-risk.js';
import type { ReminderContext, ReminderSituation } from './types.js';

/**
 * Priority: a live group with something at stake → awaiting_evidence →
 * in_progress_* → missed_yesterday → streak_at_risk → first_week →
 * time-of-day habit situations → open_default. An in-progress nudge is about
 * the occurrence already started, so it never switches to a group.
 */
export function selectSituation(context: ReminderContext): ReminderSituation {
  if (context.rivalry && context.nudgeKind !== 'in_progress_nudge') {
    return context.rivalry.situation;
  }

  if (context.nudgeKind === 'in_progress_nudge') {
    if (context.lead?.status === 'awaiting_evidence') {
      return 'awaiting_evidence';
    }

    const measured = context.lead?.measuredCount ?? 0;
    const target = context.lead?.targetCount;
    if (
      target != null &&
      target > 0 &&
      measured > 0 &&
      measured < target
    ) {
      return 'in_progress_partial';
    }

    return 'in_progress_none';
  }

  if (context.missedYesterday) {
    return 'missed_yesterday';
  }

  if (isStreakEndingTonight(context)) {
    return 'streak_at_risk';
  }

  if (context.firstWeek) {
    return 'first_week';
  }

  const hour = Math.floor(context.localMinute / 60);

  if (context.nudgeKind === 'habit_slot' && hour < 12 && context.doneCount === 0) {
    return 'morning_nothing_done';
  }

  if (
    context.nudgeKind === 'habit_slot' &&
    hour >= 12 &&
    hour < 17 &&
    context.doneCount >= 1 &&
    context.openCount >= 1
  ) {
    return 'midday_almost_done';
  }

  if (hour >= 17) {
    if (context.streakAtRisk && context.openCount >= 1) {
      return 'evening_streak';
    }

    return 'evening_open';
  }

  return 'open_default';
}

function isStreakEndingTonight(context: ReminderContext): boolean {
  return (
    context.streakAtRisk &&
    context.streakDays >= STREAK_AT_RISK_MIN_DAYS &&
    context.localMinute >= STREAK_AT_RISK_FROM_MINUTE
  );
}
