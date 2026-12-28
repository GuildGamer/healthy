import { Inject, Injectable, Logger } from '@nestjs/common';
import type { PrismaClient } from '@product/db';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import { BadgeAwardService } from './badge-award.service.js';

/**
 * Awards from history with `seenAt` set, so an update does not open a stack
 * of announcements. Safe to re-run: evaluate is idempotent on sourceId.
 */
@Injectable()
export class BadgeBackfillService {
  private readonly logger = new Logger(BadgeBackfillService.name);

  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaClient,
    private readonly awards: BadgeAwardService,
  ) {}

  async backfillAll(seenAt: Date = new Date()): Promise<{ users: number }> {
    const users = await this.prisma.user.findMany({ select: { id: true } });

    for (const user of users) {
      await this.backfillUser(user.id, seenAt);
    }

    this.logger.log(`Backfilled badges for ${users.length} members`);
    return { users: users.length };
  }

  async backfillUser(userId: string, seenAt: Date = new Date()): Promise<void> {
    const logs = await this.prisma.deviceActivityLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });

    for (const log of logs) {
      if (log.source !== 'in_app_pose' && log.source !== 'in_app_gps') {
        continue;
      }

      await this.awards.evaluate(
        userId,
        {
          kind: 'camera_set',
          sourceKind: log.userChallengeId ? 'challenge_set' : 'practice_set',
          sourceId: log.id,
          metric: log.metric,
          source: log.source,
          count: log.count ?? 0,
          durationSeconds: log.durationSeconds ?? 0,
          distanceMeters: log.distanceMeters ?? 0,
          occurredAt: log.endedAt ?? log.createdAt,
          proofClipId: null,
        },
        { seenAt },
      );
    }

    const attempts = await this.prisma.matchAttempt.findMany({
      where: { userId },
      orderBy: { recordedAt: 'asc' },
    });

    for (const attempt of attempts) {
      await this.awards.evaluate(
        userId,
        {
          kind: 'match_attempt',
          sourceId: attempt.id,
          matchId: attempt.matchId,
          occurredAt: attempt.performedAt ?? attempt.recordedAt,
          proofClipId: null,
        },
        { seenAt },
      );
    }

    const settled = await this.prisma.match.findMany({
      where: {
        status: 'completed',
        participants: { some: { userId, acceptedAt: { not: null } } },
      },
      select: { id: true },
    });

    for (const match of settled) {
      await this.awards.evaluate(userId, { kind: 'match_settled', matchId: match.id }, { seenAt });
    }

    const clearedDays = await this.prisma.userChallenge.findMany({
      where: { userId, frequency: 'daily', status: 'completed' },
      select: { periodKey: true },
      distinct: ['periodKey'],
      orderBy: { periodKey: 'asc' },
    });

    for (const row of clearedDays) {
      await this.awards.evaluate(
        userId,
        { kind: 'deck_day', sourceId: row.periodKey, dayKey: row.periodKey },
        { seenAt },
      );
    }

    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      select: { bestStreakDays: true, currentStreakDays: true, bestStreakWeeks: true },
    });
    const streakDays = Math.max(profile?.bestStreakDays ?? 0, profile?.currentStreakDays ?? 0);
    const activeDayCount = await this.prisma.userActiveDay.count({ where: { userId } });
    if (activeDayCount > 0) {
      await this.awards.evaluate(
        userId,
        {
          kind: 'streak',
          sourceId: `backfill-streak:${userId}`,
          currentStreakDays: streakDays,
          currentStreakWeeks: profile?.bestStreakWeeks ?? 0,
          activeDayCount,
          occurredAt: new Date(),
        },
        { seenAt },
      );
    }
  }
}
