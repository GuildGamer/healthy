import { Inject, Injectable } from '@nestjs/common';
import type { DeviceMetric, PrismaClient } from '@product/db';
import { PRISMA } from '../../database/prisma.tokens.js';
import { quietStateFor, type QuietState } from './quiet-challenge.js';

/** Moved this recently means they left an activity, not the app. */
const ACTIVE_ELSEWHERE_MS = 14 * 24 * 60 * 60 * 1000;

export type QuietChallenge = QuietState & {
  enrollmentId: string;
  userId: string;
  challengeId: string;
  title: string;
  deviceMetric: DeviceMetric | null;
};

/** Which of a member's activities have gone quiet, and what is due for each. */
@Injectable()
export class QuietChallengesService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {}

  async quietFor(userIds: readonly string[], now: Date): Promise<QuietChallenge[]> {
    if (userIds.length === 0) {
      return [];
    }

    const inUsers = { in: [...userIds] };
    const enrollments = await this.prisma.challengeEnrollment.findMany({
      where: { userId: inUsers, isActive: true, challenge: { isActive: true } },
      select: {
        id: true,
        userId: true,
        challengeId: true,
        frequency: true,
        enrolledAt: true,
        quietAskedAt: true,
        quietRemindedAt: true,
        quietKeptAt: true,
        challenge: { select: { title: true, deviceMetric: true } },
      },
    });
    if (enrollments.length === 0) {
      return [];
    }

    const [completed, sets, contests] = await Promise.all([
      this.prisma.userChallenge.groupBy({
        by: ['userId', 'challengeId'],
        where: { userId: inUsers, completedAt: { not: null } },
        _max: { completedAt: true },
      }),
      this.prisma.deviceActivityLog.groupBy({
        by: ['userId', 'metric'],
        where: { userId: inUsers },
        _max: { createdAt: true },
      }),
      this.prisma.matchParticipant.findMany({
        where: {
          userId: inUsers,
          acceptedAt: { not: null },
          match: { status: 'open', endsAt: { gt: now } },
        },
        select: { userId: true, match: { select: { metric: true } } },
      }),
    ]);

    const completedAt = new Map(
      completed.map((row) => [`${row.userId}:${row.challengeId}`, row._max.completedAt]),
    );
    const setAt = new Map(sets.map((row) => [`${row.userId}:${row.metric}`, row._max.createdAt]));
    const contested = new Set(contests.map((row) => `${row.userId}:${row.match.metric}`));
    const lastMovedAt = new Map<string, Date>();
    for (const [key, at] of [...completedAt, ...setAt]) {
      const userId = key.slice(0, key.indexOf(':'));
      const latest = latestOf(lastMovedAt.get(userId), at);
      if (latest) {
        lastMovedAt.set(userId, latest);
      }
    }

    return enrollments.flatMap((row) => {
      const metricKey = `${row.userId}:${row.challenge.deviceMetric ?? ''}`;
      const movedAt = lastMovedAt.get(row.userId);
      const state = quietStateFor(
        {
          frequency: row.frequency,
          enrolledAt: row.enrolledAt,
          lastDoneAt: latestOf(
            completedAt.get(`${row.userId}:${row.challengeId}`),
            row.challenge.deviceMetric ? setAt.get(metricKey) : null,
          ),
          askedAt: row.quietAskedAt,
          remindedAt: row.quietRemindedAt,
          keptAt: row.quietKeptAt,
          isInLiveContest: contested.has(metricKey),
          isActiveElsewhere:
            movedAt !== undefined && now.getTime() - movedAt.getTime() <= ACTIVE_ELSEWHERE_MS,
        },
        now,
      );

      return state.isQuiet
        ? [
            {
              ...state,
              enrollmentId: row.id,
              userId: row.userId,
              challengeId: row.challengeId,
              title: row.challenge.title,
              deviceMetric: row.challenge.deviceMetric,
            },
          ]
        : [];
    });
  }
}

function latestOf(left: Date | null | undefined, right: Date | null | undefined): Date | null {
  if (!left || !right) {
    return left ?? right ?? null;
  }

  return left > right ? left : right;
}
