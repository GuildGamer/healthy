import { Inject, Injectable } from '@nestjs/common';
import type { PrismaClient } from '@product/db';
import { ACTIVITY_PROOF_CLIP_ARGS } from '../../../shared/constants/activity-proof-clip.js';
import { LOCAL_DAY_LAG_MS, LOCAL_DAY_LEAD_MS } from '../../../shared/constants/local-day.js';
import { type AuthenticatedUser, requireUser } from '../../../shared/types/authenticated-user.js';
import { activityProofClipFrom } from '../../../shared/utils/activity-proof-clip.js';
import {
  DEFAULT_TIME_ZONE,
  dayKeyFor,
  instantOnLocalDay,
  shiftDayKey,
} from '../../../shared/utils/day-key.js';
import { periodKeyFor } from '../../../shared/utils/period-key.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import { challengeMarkFor, challengeTitleFor, photoCheckOutcomeFor } from './challenge-mark.js';
import { shareResultFor } from './share-result.js';
import {
  CHALLENGE_MARK_SELECT,
  ENROLLMENT_GOAL_SELECT,
} from './constants/challenge-mark-select.js';
import { HISTORY_WINDOW_DAYS } from './constants/progress.js';
import type {
  MetricPeriodStatsDto,
  PeriodReportDto,
  ProgressDayDetailDto,
  ProgressDaysDto,
} from './dto/index.js';
import { buildProgressDayDetail } from './progress-day-detail.js';
import { buildProgressDays, dayKeysNewestFirst } from './progress-days.js';
import { greaterBestSet, maxMeasuredSessionAmount } from './best-set.js';
import {
  inclusiveDayCount,
  metricUnit,
  periodWindowFor,
  sessionAmount,
} from './period-window.js';
import type {
  ContestSetRow,
  DailyOccurrence,
  LedgerDayRow,
  LedgerDetailRow,
  MemberClock,
  PracticeRow,
} from './types/progress.js';
import type { DeviceMetric } from '@product/db';
import {
  REPORT_STATS_METRICS,
  type MetricPeriod,
  type PeriodReportPeriod,
} from '@product/contract';
import { matchMetricSchema } from '@product/contract/match-board';
import {
  contestSetDedupeKey,
  withoutMatchAttemptActivityMirror,
} from '../matches/constants/match.js';

type InstantRange = { from: Date; to: Date };

/**
 * Looking back: one summary per day, and what a single day held. Points come
 * from the ledger. A finish may carry reps, minutes, glasses, or a gym
 * check-in. Readings are never selected.
 */
@Injectable()
export class ProgressService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {}

  async days(
    currentUser: AuthenticatedUser | null | undefined,
    now: Date = new Date(),
  ): Promise<ProgressDaysDto> {
    const user = requireUser(currentUser);
    const clock = await this.memberClock(user.id, now);
    const windowStartKey = shiftDayKey(clock.dayKey, -(HISTORY_WINDOW_DAYS - 1));
    const firstDayKey = clock.joinedDayKey > windowStartKey ? clock.joinedDayKey : windowStartKey;

    const [occurrences, ledger, activity] = await Promise.all([
      this.dailyOccurrences(user.id, firstDayKey, clock.dayKey),
      this.ledgerDayRows(user.id, firstDayKey, clock),
      this.activityInWindow(user.id, firstDayKey, clock.dayKey, clock.timeZone),
    ]);

    return {
      dayKey: clock.dayKey,
      weekStartKey: clock.weekStartKey,
      joinedDayKey: clock.joinedDayKey,
      days: buildProgressDays({
        dayKeys: dayKeysNewestFirst(firstDayKey, clock.dayKey),
        occurrences,
        ledger,
        measuredDayKeys: this.measuredDayKeysFrom(activity),
      }),
    };
  }

  async day(
    currentUser: AuthenticatedUser | null | undefined,
    dayKey: string,
    now: Date = new Date(),
  ): Promise<ProgressDayDetailDto> {
    const user = requireUser(currentUser);
    const clock = await this.memberClock(user.id, now);
    const range = this.instantsAround(dayKey, dayKey);
    const isOnDay = (at: Date) => dayKeyFor(clock.timeZone, at) === dayKey;

    const [ledger, dailyOccurrences, contestSets, practice] = await Promise.all([
      this.ledgerDetailRows(user.id, range),
      this.dailyOccurrences(user.id, dayKey, dayKey),
      this.contestSetRows(user.id, range),
      this.practiceRows(user.id, range),
    ]);

    return buildProgressDayDetail({
      dayKey,
      ledger: ledger.filter((row) => isOnDay(row.createdAt)),
      dailyOccurrences,
      contestSets: contestSets.filter((set) => isOnDay(set.createdAt)),
      practice: practice.filter((session) => isOnDay(session.createdAt)),
    });
  }

  /**
   * Week / month / year recap: how many days you showed up, and the strongest
   * measured metric in that window for the share poster meta line.
   */
  async periodReport(
    currentUser: AuthenticatedUser | null | undefined,
    period: PeriodReportPeriod,
    now: Date = new Date(),
    onDayKey?: string,
  ): Promise<PeriodReportDto> {
    const user = requireUser(currentUser);
    const today = await this.memberClock(user.id, now);
    const onInstant =
      onDayKey !== undefined && onDayKey < today.dayKey
        ? instantOnLocalDay(onDayKey, today.timeZone)
        : null;
    const clock = onInstant
      ? this.clockFrom(today.timeZone, today.joinedDayKey, onInstant)
      : today;
    const window = periodWindowFor({
      period,
      dayKey: clock.dayKey,
      weekStartKey: clock.weekStartKey,
      joinedDayKey: clock.joinedDayKey,
    });

    const [occurrences, activity] = await Promise.all([
      this.dailyOccurrences(user.id, window.startDayKey, window.endDayKey),
      this.activityInWindow(user.id, window.startDayKey, window.endDayKey, clock.timeZone),
    ]);

    const activeDays = new Set([
      ...occurrences.filter((row) => row.isRewarded).map((row) => row.dayKey),
      ...this.measuredDayKeysFrom(activity),
    ]).size;
    const metrics = this.metricsFrom(activity);
    const highlight = this.highlightFrom(activity) ?? metrics[0] ?? null;

    return {
      period,
      periodLabel: window.periodLabel,
      activeDays,
      highlight,
      metrics,
      startDayKey: window.startDayKey,
      endDayKey: window.endDayKey,
    };
  }

  /**
   * Personal best for one metric: max single-session measured amount from habit
   * logs and contest sets (attempts are mirrored into logs when possible).
   */
  async bestSet(
    currentUser: AuthenticatedUser | null | undefined,
    metric: DeviceMetric,
  ): Promise<{ bestSet: number | null }> {
    const user = requireUser(currentUser);

    const contestMetric = matchMetricSchema.safeParse(metric);

    const [logRows, attemptRows] = await Promise.all([
      this.prisma.deviceActivityLog.findMany({
        where: {
          userId: user.id,
          metric,
          source: { not: 'manual' },
        },
        select: { count: true, durationSeconds: true },
      }),
      contestMetric.success
        ? this.prisma.matchAttempt.findMany({
            where: {
              userId: user.id,
              match: { metric: contestMetric.data },
            },
            select: { count: true, durationSeconds: true },
          })
        : Promise.resolve([]),
    ]);

    const fromLogs = maxMeasuredSessionAmount(metric, logRows);
    const fromAttempts = maxMeasuredSessionAmount(metric, attemptRows);

    return { bestSet: greaterBestSet(fromLogs, fromAttempts) };
  }

  /** Totals for one metric across a week, month, or the whole membership. */
  async metricPeriodStats(
    currentUser: AuthenticatedUser | null | undefined,
    metric: DeviceMetric,
    period: MetricPeriod,
    now: Date = new Date(),
  ): Promise<MetricPeriodStatsDto> {
    const user = requireUser(currentUser);
    const clock = await this.memberClock(user.id, now);
    const window = periodWindowFor({
      period,
      dayKey: clock.dayKey,
      weekStartKey: clock.weekStartKey,
      joinedDayKey: clock.joinedDayKey,
    });

    const activity = await this.activityInWindow(
      user.id,
      window.startDayKey,
      window.endDayKey,
      clock.timeZone,
      metric,
    );

    let count = 0;
    const byDay = new Map<string, number>();
    for (const row of activity) {
      const amount = sessionAmount(row.metric, row.count, row.durationSeconds);
      count += amount;
      byDay.set(row.dayKey, (byDay.get(row.dayKey) ?? 0) + amount);
    }

    let bestDay: MetricPeriodStatsDto['bestDay'] = null;
    for (const [dayKey, dayCount] of byDay) {
      if (dayCount <= 0) {
        continue;
      }
      if (!bestDay || dayCount > bestDay.count) {
        bestDay = { dayKey, count: dayCount };
      }
    }

    const windowDays = inclusiveDayCount(window.startDayKey, window.endDayKey);

    return {
      metric,
      period,
      periodLabel: window.periodLabel,
      count,
      unit: metricUnit(metric),
      activeDays: byDay.size,
      windowDays,
      bestDay,
      avgPerDay: Math.floor(count / windowDays),
      startDayKey: period === 'all' ? null : window.startDayKey,
      endDayKey: window.endDayKey,
    };
  }

  /** Local days with a measured set that actually moved (reps or duration). */
  private measuredDayKeysFrom(
    activity: {
      metric: DeviceMetric;
      count: number | null;
      durationSeconds: number | null;
      dayKey: string;
    }[],
  ): Set<string> {
    const days = new Set<string>();
    for (const row of activity) {
      if (sessionAmount(row.metric, row.count, row.durationSeconds) > 0) {
        days.add(row.dayKey);
      }
    }
    return days;
  }

  private activityTotals(
    activity: { metric: DeviceMetric; count: number | null; durationSeconds: number | null }[],
  ): Map<DeviceMetric, number> {
    const totals = new Map<DeviceMetric, number>();
    for (const row of activity) {
      const amount = sessionAmount(row.metric, row.count, row.durationSeconds);
      if (amount <= 0) {
        continue;
      }
      totals.set(row.metric, (totals.get(row.metric) ?? 0) + amount);
    }
    return totals;
  }

  /** Every shareable workout with a positive total, in Reports display order. */
  private metricsFrom(
    activity: { metric: DeviceMetric; count: number | null; durationSeconds: number | null }[],
  ): NonNullable<PeriodReportDto['metrics']> {
    const totals = this.activityTotals(activity);
    const metrics: NonNullable<PeriodReportDto['metrics']> = [];

    for (const metric of REPORT_STATS_METRICS) {
      const count = totals.get(metric);
      if (count === undefined || count <= 0) {
        continue;
      }
      metrics.push({
        metric,
        count,
        unit: metricUnit(metric),
      });
    }

    return metrics;
  }

  private highlightFrom(
    activity: { metric: DeviceMetric; count: number | null; durationSeconds: number | null }[],
  ): PeriodReportDto['highlight'] {
    const totals = this.activityTotals(activity);

    let best: { metric: DeviceMetric; count: number } | null = null;
    for (const [metric, count] of totals) {
      if (!matchMetricSchema.safeParse(metric).success) {
        continue;
      }
      if (!best || count > best.count) {
        best = { metric, count };
      }
    }

    if (!best) {
      return null;
    }

    return {
      metric: best.metric,
      count: best.count,
      unit: metricUnit(best.metric),
    };
  }

  /** Every measured session in the window (challenge finishes and free sets). */
  private async activityInWindow(
    userId: string,
    startDayKey: string,
    endDayKey: string,
    timeZone: string,
    metric?: DeviceMetric,
  ): Promise<
    {
      metric: DeviceMetric;
      count: number | null;
      durationSeconds: number | null;
      dayKey: string;
    }[]
  > {
    const range = this.instantsAround(startDayKey, endDayKey);
    const rows = await this.prisma.deviceActivityLog.findMany({
      where: {
        userId,
        createdAt: { gte: range.from, lt: range.to },
        ...(metric ? { metric } : {}),
      },
      select: { metric: true, count: true, durationSeconds: true, createdAt: true },
    });

    return rows
      .map((row) => ({
        metric: row.metric,
        count: row.count,
        durationSeconds: row.durationSeconds,
        dayKey: dayKeyFor(timeZone, row.createdAt),
      }))
      .filter((row) => row.dayKey >= startDayKey && row.dayKey <= endDayKey);
  }

  private async memberClock(userId: string, now: Date): Promise<MemberClock> {
    const [profile, account] = await Promise.all([
      this.prisma.userProfile.findUnique({ where: { userId }, select: { timeZone: true } }),
      this.prisma.user.findUnique({ where: { id: userId }, select: { createdAt: true } }),
    ]);
    const timeZone = profile?.timeZone ?? DEFAULT_TIME_ZONE;
    const joinedDayKey = account
      ? dayKeyFor(timeZone, account.createdAt)
      : dayKeyFor(timeZone, now);

    return this.clockFrom(timeZone, joinedDayKey, now);
  }

  private clockFrom(timeZone: string, joinedDayKey: string, at: Date): MemberClock {
    const dayKey = periodKeyFor('daily', timeZone, at);

    return {
      timeZone,
      dayKey,
      weekStartKey: periodKeyFor('weekly', timeZone, at),
      joinedDayKey: joinedDayKey < dayKey ? joinedDayKey : dayKey,
    };
  }

  /** Wide enough to hold every local day from `firstDayKey` to `lastDayKey`, in any zone. */
  private instantsAround(firstDayKey: string, lastDayKey: string): InstantRange {
    const lastMidnight = Date.parse(`${shiftDayKey(lastDayKey, 1)}T00:00:00.000Z`);
    return {
      from: new Date(Date.parse(`${firstDayKey}T00:00:00.000Z`) - LOCAL_DAY_LEAD_MS),
      to: new Date(lastMidnight + LOCAL_DAY_LAG_MS),
    };
  }

  private async dailyOccurrences(
    userId: string,
    firstDayKey: string,
    lastDayKey: string,
  ): Promise<DailyOccurrence[]> {
    const rows = await this.prisma.userChallenge.findMany({
      where: { userId, frequency: 'daily', periodKey: { gte: firstDayKey, lte: lastDayKey } },
      orderBy: [{ challenge: { sortOrder: 'asc' } }, { createdAt: 'asc' }],
      select: {
        challengeId: true,
        periodKey: true,
        status: true,
        completionOutcome: true,
        enrollment: { select: ENROLLMENT_GOAL_SELECT },
        challenge: { select: CHALLENGE_MARK_SELECT },
      },
    });

    // Legacy rows with no outcome were rewarded, as the best run counts them.
    return rows.map((row) => ({
      ...challengeMarkFor(row),
      dayKey: row.periodKey,
      isRewarded: row.status === 'completed' && row.completionOutcome !== 'penalized',
    }));
  }

  private async ledgerDayRows(
    userId: string,
    firstDayKey: string,
    clock: MemberClock,
  ): Promise<LedgerDayRow[]> {
    const range = this.instantsAround(firstDayKey, clock.dayKey);
    const rows = await this.prisma.pointLedgerEntry.findMany({
      where: { userId, createdAt: { gte: range.from, lt: range.to } },
      select: { delta: true, createdAt: true, userChallengeId: true },
    });

    return rows.map((row) => ({
      dayKey: dayKeyFor(clock.timeZone, row.createdAt),
      delta: row.delta,
      isChallengeLinked: row.userChallengeId !== null,
    }));
  }

  private async ledgerDetailRows(userId: string, range: InstantRange): Promise<LedgerDetailRow[]> {
    const rows = await this.prisma.pointLedgerEntry.findMany({
      where: { userId, createdAt: { gte: range.from, lt: range.to } },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        delta: true,
        reason: true,
        createdAt: true,
        userChallenge: {
          select: {
            id: true,
            challengeId: true,
            completedAt: true,
            enrollment: { select: ENROLLMENT_GOAL_SELECT },
            challenge: { select: CHALLENGE_MARK_SELECT },
            surpriseEvidenceRequest: { select: { status: true, windowSeconds: true } },
            deviceActivityLog: {
              select: { metric: true, durationSeconds: true, count: true },
            },
            challengeLog: { select: { payload: true } },
            proofClips: ACTIVITY_PROOF_CLIP_ARGS,
          },
        },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      delta: row.delta,
      reason: row.reason,
      createdAt: row.createdAt,
      occurrence: row.userChallenge
        ? {
            ...challengeMarkFor(row.userChallenge),
            userChallengeId: row.userChallenge.id,
            title: challengeTitleFor(row.userChallenge),
            completedAt: row.userChallenge.completedAt,
            photoCheck: photoCheckOutcomeFor(row.userChallenge),
            share: shareResultFor({
              completionKind: row.userChallenge.challenge.completionKind,
              deviceActivity: row.userChallenge.deviceActivityLog,
              challengeLogPayload: row.userChallenge.challengeLog?.payload ?? null,
            }),
            proofClip: activityProofClipFrom(row.userChallenge.proofClips),
          }
        : null,
    }));
  }

  /** Sessions that finished no challenge — the practice feed. */
  private async practiceRows(userId: string, range: InstantRange): Promise<PracticeRow[]> {
    const rows = await this.prisma.deviceActivityLog.findMany({
      where: {
        userId,
        userChallengeId: null,
        createdAt: { gte: range.from, lt: range.to },
        AND: [withoutMatchAttemptActivityMirror()],
      },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        metric: true,
        count: true,
        durationSeconds: true,
        createdAt: true,
        proofClips: ACTIVITY_PROOF_CLIP_ARGS,
      },
    });

    return rows.map(({ proofClips, ...row }) => ({
      ...row,
      proofClip: activityProofClipFrom(proofClips),
    }));
  }

  /** Contest sets that day — scored on a group board, not personal practice. */
  private async contestSetRows(userId: string, range: InstantRange): Promise<ContestSetRow[]> {
    const rows = await this.prisma.matchAttempt.findMany({
      where: {
        userId,
        OR: [
          { performedAt: { gte: range.from, lt: range.to } },
          {
            performedAt: null,
            recordedAt: { gte: range.from, lt: range.to },
          },
        ],
      },
      orderBy: [{ performedAt: 'asc' }, { recordedAt: 'asc' }],
      select: {
        id: true,
        matchId: true,
        count: true,
        clientAttemptId: true,
        performedAt: true,
        recordedAt: true,
        match: { select: { metric: true } },
        proofClips: ACTIVITY_PROOF_CLIP_ARGS,
      },
    });

    const sets: ContestAttemptSet[] = [];
    for (const row of rows) {
      const metric = matchMetricSchema.safeParse(row.match.metric);
      if (!metric.success) {
        continue;
      }
      sets.push({
        id: row.id,
        matchId: row.matchId,
        metric: metric.data,
        count: row.count,
        createdAt: row.performedAt ?? row.recordedAt,
        proofClip: activityProofClipFrom(row.proofClips),
        clientAttemptId: row.clientAttemptId,
      });
    }

    return collapseContestSetCopies(sets).sort(
      (left, right) => left.createdAt.getTime() - right.createdAt.getTime(),
    );
  }
}

type ContestAttemptSet = ContestSetRow & { clientAttemptId: string };

/**
 * One physical set can land on several group boards. History lists the work
 * once: keep the original attempt when it is still present, otherwise one copy.
 */
function collapseContestSetCopies(sets: readonly ContestAttemptSet[]): ContestSetRow[] {
  const bySet = new Map<string, ContestAttemptSet>();
  for (const set of sets) {
    const key = contestSetDedupeKey(set.clientAttemptId, set.matchId);
    const existing = bySet.get(key);
    if (!existing) {
      bySet.set(key, set);
      continue;
    }

    const existingIsCopy =
      contestSetDedupeKey(existing.clientAttemptId, existing.matchId) !== existing.clientAttemptId;
    const setIsCopy = key !== set.clientAttemptId;
    if (existingIsCopy && !setIsCopy) {
      bySet.set(key, set);
    }
  }

  return [...bySet.values()].map((set) => ({
    id: set.id,
    matchId: set.matchId,
    metric: set.metric,
    count: set.count,
    createdAt: set.createdAt,
    proofClip: set.proofClip,
  }));
}
