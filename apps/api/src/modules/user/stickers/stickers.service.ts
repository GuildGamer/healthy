import { Inject, Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import {
  stickerDefinitionById,
  type StickerAwardSourceKind,
  type StickerPendingEvent,
  type StickersBookOutput,
  type StickersDetailOutput,
  type StickersMarkSeenOutput,
  type StickersPendingOutput,
  type StickersPersonalBestOutput,
  type StickersPinOutput,
} from '@product/contract';
import type { DeviceMetric, PrismaClient } from '@product/db';
import { type AuthenticatedUser, requireUser } from '../../../shared/types/authenticated-user.js';
import { dayKeyFor } from '../../../shared/utils/day-key.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import { STICKER_HIDDEN, STICKER_NOT_HELD, STICKER_UNKNOWN } from './errors/stickers.errors.js';
import { rarityFromStat } from './rarity-from-stat.js';
import { personalBestFrom } from './rules/personal-best.js';
import { buildStickerBook, statKey, type BookAward } from './sticker-book.js';
import { buildStickerDetail, type ProofSource } from './sticker-detail.js';
import {
  countFinishedContestsInMonth,
  loadActivityRows,
  loadTimeZone,
  monthTally,
} from './sticker-history.js';
import { bestByMetricFrom, type BookFacts } from './sticker-progress.js';

const PENDING_LIMIT = 20;

@Injectable()
export class StickersService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {}

  async book(currentUser: AuthenticatedUser | null): Promise<StickersBookOutput> {
    const user = requireUser(currentUser);
    const [awards, stats, facts, timeZone] = await Promise.all([
      this.loadAwards(user.id),
      this.loadStats(),
      this.loadFacts(user.id),
      loadTimeZone(this.prisma, user.id),
    ]);

    return buildStickerBook({
      awards,
      stats,
      facts,
      currentMonth: dayKeyFor(timeZone, new Date()).slice(0, 7),
    });
  }

  async detail(
    currentUser: AuthenticatedUser | null,
    stickerId: string,
  ): Promise<StickersDetailOutput> {
    const user = requireUser(currentUser);
    const sticker = stickerDefinitionById(stickerId);
    if (!sticker) {
      throw new ORPCError('BAD_REQUEST', { message: STICKER_UNKNOWN });
    }

    const [award, events, facts] = await Promise.all([
      this.prisma.stickerAward.findUnique({
        where: { userId_stickerId: { userId: user.id, stickerId } },
        select: { level: true, count: true, firstEarnedAt: true },
      }),
      this.prisma.stickerAwardEvent.findMany({
        where: { userId: user.id, stickerId },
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

    if (sticker.hidden && !award) {
      throw new ORPCError('NOT_FOUND', { message: STICKER_HIDDEN });
    }

    const latest = events[events.length - 1] ?? null;
    const [stat, proofSource] = await Promise.all([
      this.prisma.stickerStat.findUnique({
        where: { stickerId_level: { stickerId, level: award?.level ?? 0 } },
        select: { holders: true, activeMembers: true },
      }),
      latest ? this.proofSourceFor(user.id, latest, sticker.metric) : Promise.resolve(null),
    ]);

    return buildStickerDetail({
      sticker,
      award,
      events,
      rarity: rarityFromStat(stat),
      facts,
      proofSource,
    });
  }

  async pending(currentUser: AuthenticatedUser | null): Promise<StickersPendingOutput> {
    const user = requireUser(currentUser);
    const events = await this.prisma.stickerAwardEvent.findMany({
      where: { userId: user.id, seenAt: null },
      orderBy: { createdAt: 'asc' },
      take: PENDING_LIMIT,
    });

    const mapped = await Promise.all(events.map((event) => this.toPendingEvent(event)));
    const visible = mapped.filter((event): event is StickerPendingEvent => event !== null);

    return { events: rarestFirst(visible) };
  }

  async markSeen(
    currentUser: AuthenticatedUser | null,
    eventIds: readonly string[],
  ): Promise<StickersMarkSeenOutput> {
    const user = requireUser(currentUser);
    const seenAt = new Date();
    const owned = await this.prisma.stickerAwardEvent.findMany({
      where: { userId: user.id, id: { in: [...eventIds] } },
      select: { id: true },
    });
    const seenIds = owned.map((row) => row.id);

    if (seenIds.length > 0) {
      await this.prisma.stickerAwardEvent.updateMany({
        where: { userId: user.id, id: { in: seenIds }, seenAt: null },
        data: { seenAt },
      });
    }

    return { seenIds };
  }

  async pin(
    currentUser: AuthenticatedUser | null,
    stickerId: string | null,
  ): Promise<StickersPinOutput> {
    const user = requireUser(currentUser);

    if (stickerId === null) {
      await this.prisma.userProfile.update({
        where: { userId: user.id },
        data: { pinnedStickerId: null },
      });
      return { pinnedStickerId: null };
    }

    if (!stickerDefinitionById(stickerId)) {
      throw new ORPCError('BAD_REQUEST', { message: STICKER_UNKNOWN });
    }

    const held = await this.prisma.stickerAward.findUnique({
      where: { userId_stickerId: { userId: user.id, stickerId } },
      select: { stickerId: true },
    });

    if (!held) {
      throw new ORPCError('BAD_REQUEST', { message: STICKER_NOT_HELD });
    }

    await this.prisma.userProfile.update({
      where: { userId: user.id },
      data: { pinnedStickerId: stickerId },
    });

    return { pinnedStickerId: stickerId };
  }

  /** Whether a set just finished beats the person's earlier camera-counted sets (the share card's "New PB"). */
  async personalBest(
    currentUser: AuthenticatedUser | null,
    metric: DeviceMetric,
    amount: number,
  ): Promise<StickersPersonalBestOutput> {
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
    return this.prisma.stickerAward.findMany({
      where: { userId },
      select: {
        stickerId: true,
        level: true,
        count: true,
        firstEarnedAt: true,
        lastEarnedAt: true,
      },
    });
  }

  private async loadStats(): Promise<Map<string, { holders: number; activeMembers: number }>> {
    const rows = await this.prisma.stickerStat.findMany({
      select: { stickerId: true, level: true, holders: true, activeMembers: true },
    });

    return new Map(rows.map((row) => [statKey(row.stickerId, row.level), row] as const));
  }

  private async loadFacts(userId: string): Promise<BookFacts> {
    const [logs, timeZone, profile] = await Promise.all([
      loadActivityRows(this.prisma, userId),
      loadTimeZone(this.prisma, userId),
      this.prisma.userProfile.findUnique({
        where: { userId },
        select: { currentStreakDays: true, bestStreakDays: true },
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
      month: monthTally(logs, timeZone, month, today, contestsFinished),
    };
  }

  private async proofSourceFor(
    userId: string,
    event: {
      sourceKind: StickerAwardSourceKind;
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
      summary: event.sourceKind === 'streak' ? 'Day after day' : 'The whole deck',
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
    stickerId: string;
    level: number;
    sourceKind: StickerAwardSourceKind;
    sourceId: string;
    proofClipId: string | null;
    createdAt: Date;
  }): Promise<StickerPendingEvent | null> {
    const sticker = stickerDefinitionById(event.stickerId);
    if (!sticker) {
      return null;
    }

    const stat = await this.prisma.stickerStat.findUnique({
      where: { stickerId_level: { stickerId: event.stickerId, level: event.level } },
      select: { holders: true, activeMembers: true },
    });

    return {
      id: event.id,
      stickerId: event.stickerId,
      sticker,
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

/** Lower share is rarer. Events with no rarity yet sit after the ones that have it. */
function rarestFirst(events: StickerPendingEvent[]): StickerPendingEvent[] {
  return [...events].sort((left, right) => {
    const leftShare = left.rarity?.share ?? Number.POSITIVE_INFINITY;
    const rightShare = right.rarity?.share ?? Number.POSITIVE_INFINITY;
    if (leftShare !== rightShare) {
      return leftShare - rightShare;
    }

    return left.createdAt.localeCompare(right.createdAt);
  });
}
