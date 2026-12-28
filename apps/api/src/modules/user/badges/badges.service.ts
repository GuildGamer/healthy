import { Inject, Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import {
  badgeDefinitionById,
  isBadgeActive,
  type BadgeAwardSourceKind,
  type BadgeKind,
  type BadgePendingEvent,
  type BadgesBookOutput,
  type BadgesDetailOutput,
  type BadgesMarkSeenOutput,
  type BadgesPendingOutput,
  type BadgesPersonalBestOutput,
  type BadgesPinOutput,
} from '@product/contract';
import type { DeviceMetric, PrismaClient } from '@product/db';
import { type AuthenticatedUser, requireUser } from '../../../shared/types/authenticated-user.js';
import { dayKeyFor } from '../../../shared/utils/day-key.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import { BADGE_HIDDEN, BADGE_NOT_HELD, BADGE_UNKNOWN } from './errors/badges.errors.js';
import { rarityFromStat } from './rarity-from-stat.js';
import { personalBestDayKeys, personalBestFrom } from './rules/personal-best.js';
import { buildBadgeBook, statKey, type BookAward } from './badge-book.js';
import { buildBadgeDetail, type ProofSource } from './badge-detail.js';
import {
  countFinishedContestsInMonth,
  loadActivityRows,
  loadTimeZone,
  monthTally,
} from './badge-history.js';
import { bestByMetricFrom, type BookFacts } from './badge-progress.js';

const PENDING_LIMIT = 20;

@Injectable()
export class BadgesService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {}

  async book(currentUser: AuthenticatedUser | null): Promise<BadgesBookOutput> {
    const user = requireUser(currentUser);
    const [awards, stats, facts, profile] = await Promise.all([
      this.loadAwards(user.id),
      this.loadStats(),
      this.loadFacts(user.id),
      this.prisma.userProfile.findUnique({
        where: { userId: user.id },
        select: { pinnedBadgeId: true },
      }),
    ]);

    return buildBadgeBook({
      awards,
      stats,
      facts,
      pinnedBadgeId: profile?.pinnedBadgeId ?? null,
    });
  }

  async detail(
    currentUser: AuthenticatedUser | null,
    badgeId: string,
  ): Promise<BadgesDetailOutput> {
    const user = requireUser(currentUser);
    const badge = badgeDefinitionById(badgeId);
    if (!badge) {
      throw new ORPCError('BAD_REQUEST', { message: BADGE_UNKNOWN });
    }

    const [award, events, facts] = await Promise.all([
      this.prisma.badgeAward.findUnique({
        where: { userId_badgeId: { userId: user.id, badgeId } },
        select: { level: true, count: true, firstEarnedAt: true },
      }),
      this.prisma.badgeAwardEvent.findMany({
        where: { userId: user.id, badgeId },
        orderBy: { createdAt: 'asc' },
        select: {
          level: true,
          sourceKind: true,
          sourceId: true,
          proofClipId: true,
          createdAt: true,
        },
      }),
      this.loadFacts(user.id),
    ]);

    if (!isBadgeActive(badge.id) && !award) {
      throw new ORPCError('NOT_FOUND', { message: badge.hidden ? BADGE_HIDDEN : BADGE_UNKNOWN });
    }

    const latest = events[events.length - 1] ?? null;
    const heldLevel = award?.level ?? 0;
    const nextLevel = isBadgeActive(badge.id)
      ? nextLadderStatLevel(badge.kind, badge.levels !== null, heldLevel)
      : null;
    const [stat, nextStat, proofSource] = await Promise.all([
      this.prisma.badgeStat.findUnique({
        where: { badgeId_level: { badgeId, level: heldLevel } },
        select: { holders: true, activeMembers: true },
      }),
      nextLevel === null
        ? Promise.resolve(null)
        : this.prisma.badgeStat.findUnique({
            where: { badgeId_level: { badgeId, level: nextLevel } },
            select: { holders: true, activeMembers: true },
          }),
      latest ? this.proofSourceFor(user.id, latest, badge.metric) : Promise.resolve(null),
    ]);

    return buildBadgeDetail({
      badge,
      award,
      events,
      rarity: rarityFromStat(stat),
      nextRarity: rarityFromStat(nextStat),
      facts,
      proofSource,
    });
  }

  async pending(currentUser: AuthenticatedUser | null): Promise<BadgesPendingOutput> {
    const user = requireUser(currentUser);
    const events = await this.prisma.badgeAwardEvent.findMany({
      where: { userId: user.id, seenAt: null },
      orderBy: { createdAt: 'asc' },
      take: PENDING_LIMIT,
    });

    const mapped = await Promise.all(events.map((event) => this.toPendingEvent(event)));
    const visible = mapped.filter((event): event is BadgePendingEvent => event !== null);

    return { events: rarestFirst(visible) };
  }

  async markSeen(
    currentUser: AuthenticatedUser | null,
    eventIds: readonly string[],
  ): Promise<BadgesMarkSeenOutput> {
    const user = requireUser(currentUser);
    const seenAt = new Date();
    const owned = await this.prisma.badgeAwardEvent.findMany({
      where: { userId: user.id, id: { in: [...eventIds] } },
      select: { id: true },
    });
    const seenIds = owned.map((row) => row.id);

    if (seenIds.length > 0) {
      await this.prisma.badgeAwardEvent.updateMany({
        where: { userId: user.id, id: { in: seenIds }, seenAt: null },
        data: { seenAt },
      });
    }

    return { seenIds };
  }

  async pin(
    currentUser: AuthenticatedUser | null,
    badgeId: string | null,
  ): Promise<BadgesPinOutput> {
    const user = requireUser(currentUser);

    if (badgeId === null) {
      await this.prisma.userProfile.update({
        where: { userId: user.id },
        data: { pinnedBadgeId: null },
      });
      return { pinnedBadgeId: null };
    }

    if (!badgeDefinitionById(badgeId)) {
      throw new ORPCError('BAD_REQUEST', { message: BADGE_UNKNOWN });
    }

    const held = await this.prisma.badgeAward.findUnique({
      where: { userId_badgeId: { userId: user.id, badgeId } },
      select: { badgeId: true },
    });

    if (!held) {
      throw new ORPCError('BAD_REQUEST', { message: BADGE_NOT_HELD });
    }

    await this.prisma.userProfile.update({
      where: { userId: user.id },
      data: { pinnedBadgeId: badgeId },
    });

    return { pinnedBadgeId: badgeId };
  }

  /** Whether a set just finished beats the person's earlier camera-counted sets (the share card's "New PB"). */
  async personalBest(
    currentUser: AuthenticatedUser | null,
    metric: DeviceMetric,
    amount: number,
  ): Promise<BadgesPersonalBestOutput> {
    const user = requireUser(currentUser);
    const rows = await this.prisma.deviceActivityLog.findMany({
      where: { userId: user.id, metric },
      select: {
        metric: true,
        source: true,
        count: true,
        durationSeconds: true,
        distanceMeters: true,
        endedAt: true,
        createdAt: true,
      },
    });
    return personalBestFrom(rows, metric, amount, new Date());
  }

  private async loadAwards(userId: string): Promise<BookAward[]> {
    return this.prisma.badgeAward.findMany({
      where: { userId },
      select: {
        badgeId: true,
        level: true,
        count: true,
        firstEarnedAt: true,
        lastEarnedAt: true,
      },
    });
  }

  private async loadStats(): Promise<Map<string, { holders: number; activeMembers: number }>> {
    const rows = await this.prisma.badgeStat.findMany({
      select: { badgeId: true, level: true, holders: true, activeMembers: true },
    });

    return new Map(rows.map((row) => [statKey(row.badgeId, row.level), row] as const));
  }

  private async loadFacts(userId: string): Promise<BookFacts> {
    const [logs, timeZone, activeDayCount, profile] = await Promise.all([
      loadActivityRows(this.prisma, userId),
      loadTimeZone(this.prisma, userId),
      this.prisma.userActiveDay.count({ where: { userId } }),
      this.prisma.userProfile.findUnique({
        where: { userId },
        select: {
          currentStreakDays: true,
          bestStreakDays: true,
          currentStreakWeeks: true,
          bestStreakWeeks: true,
        },
      }),
    ]);
    const today = dayKeyFor(timeZone, new Date());
    const month = today.slice(0, 7);
    const contestsFinished = await countFinishedContestsInMonth(
      this.prisma,
      userId,
      timeZone,
      month,
    );

    return {
      bestByMetric: bestByMetricFrom(logs),
      streakDays: Math.max(profile?.bestStreakDays ?? 0, profile?.currentStreakDays ?? 0),
      streakWeeks: Math.max(profile?.bestStreakWeeks ?? 0, profile?.currentStreakWeeks ?? 0),
      activeDayCount,
      personalBestDayCount: personalBestDayKeys(logs, (at) => dayKeyFor(timeZone, at)).size,
      month: monthTally(logs, timeZone, month, today, contestsFinished),
    };
  }

  private async proofSourceFor(
    userId: string,
    event: {
      sourceKind: BadgeAwardSourceKind;
      sourceId: string;
      createdAt: Date;
    },
    metric: string | null,
  ): Promise<ProofSource | null> {
    if (event.sourceKind === 'practice_set' || event.sourceKind === 'challenge_set') {
      return this.proofFromLog(userId, event.sourceId, metric);
    }

    if (event.sourceKind === 'match_attempt' || event.sourceKind === 'match_settled') {
      return this.proofFromMatch(userId, event.sourceId, event.createdAt);
    }

    return {
      summary: event.sourceKind === 'streak' ? 'Week after week' : 'The whole deck',
      durationSeconds: null,
      occurredAt: event.createdAt,
    };
  }

  private async proofFromLog(
    userId: string,
    sourceId: string,
    metric: string | null,
  ): Promise<ProofSource | null> {
    const log = await this.prisma.deviceActivityLog.findFirst({
      where: { id: sourceId, userId },
      select: {
        metric: true,
        count: true,
        durationSeconds: true,
        distanceMeters: true,
        endedAt: true,
        createdAt: true,
      },
    });
    if (!log) {
      return null;
    }

    return {
      summary: setSummary(metric ?? log.metric, log),
      durationSeconds: log.durationSeconds,
      occurredAt: log.endedAt ?? log.createdAt,
    };
  }

  private async proofFromMatch(
    userId: string,
    matchId: string,
    occurredAt: Date,
  ): Promise<ProofSource | null> {
    const attempt = await this.prisma.matchAttempt.findFirst({
      where: { matchId, userId },
      orderBy: { recordedAt: 'desc' },
      select: { count: true, durationSeconds: true, performedAt: true, recordedAt: true },
    });
    if (!attempt) {
      return {
        summary: 'On the group board',
        durationSeconds: null,
        occurredAt,
      };
    }

    return {
      summary: `The set: ${attempt.count}`,
      durationSeconds: attempt.durationSeconds,
      occurredAt: attempt.performedAt ?? attempt.recordedAt,
    };
  }

  private async toPendingEvent(event: {
    id: string;
    badgeId: string;
    level: number;
    sourceKind: BadgeAwardSourceKind;
    sourceId: string;
    proofClipId: string | null;
    createdAt: Date;
  }): Promise<BadgePendingEvent | null> {
    const badge = badgeDefinitionById(event.badgeId);
    if (!badge) {
      return null;
    }

    const stat = await this.prisma.badgeStat.findUnique({
      where: { badgeId_level: { badgeId: event.badgeId, level: event.level } },
      select: { holders: true, activeMembers: true },
    });

    return {
      id: event.id,
      badgeId: event.badgeId,
      badge,
      level: clampLevel(event.level),
      sourceKind: event.sourceKind,
      sourceId: event.sourceId,
      proofClipId: event.proofClipId,
      createdAt: event.createdAt.toISOString(),
      rarity: rarityFromStat(stat),
    };
  }
}

function setSummary(
  metric: string,
  log: { count: number | null; durationSeconds: number | null; distanceMeters: number | null },
): string {
  if (metric === 'plank') {
    return `The set: ${formatHold(log.durationSeconds ?? 0)}`;
  }

  if (metric === 'walk') {
    const km = (log.distanceMeters ?? 0) / 1_000;
    return `The walk: ${km} km`;
  }

  return `The set: ${log.count ?? 0} ${unitFor(metric)}`;
}

function formatHold(seconds: number): string {
  if (seconds % 60 === 0) {
    return `${seconds / 60} min`;
  }

  return `${seconds}s`;
}

function unitFor(metric: string): string {
  if (metric === 'pushups') {
    return 'push-ups';
  }

  if (metric === 'sit_ups') {
    return 'sit-ups';
  }

  if (metric === 'jumping_jacks') {
    return 'jumping jacks';
  }

  if (metric === 'mountain_climbers') {
    return 'mountain climbers';
  }

  return metric;
}

function clampLevel(level: number): 0 | 1 | 2 | 3 {
  if (level === 1 || level === 2 || level === 3) {
    return level;
  }

  return 0;
}

/** Next ladder stat row, or null when there is no next metal to climb. */
function nextLadderStatLevel(
  kind: BadgeKind,
  hasLevels: boolean,
  heldLevel: number,
): number | null {
  if (kind !== 'ladder' || !hasLevels || heldLevel >= 3) {
    return null;
  }

  return heldLevel + 1;
}

/** Lower share is rarer. Events with no rarity yet sit after the ones that have it. */
function rarestFirst(events: BadgePendingEvent[]): BadgePendingEvent[] {
  return [...events].sort((left, right) => {
    const leftShare = left.rarity?.share ?? Number.POSITIVE_INFINITY;
    const rightShare = right.rarity?.share ?? Number.POSITIVE_INFINITY;
    if (leftShare !== rightShare) {
      return leftShare - rightShare;
    }

    return left.createdAt.localeCompare(right.createdAt);
  });
}
