import { Inject, Injectable } from '@nestjs/common';
import {
  isSensorWorkSource,
  isWorkoutMetric,
  measuredWorkAmount,
  workPointsFor,
} from '@product/contract';
import type { PrismaClient } from '@product/db';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import {
  consistencyAwardKey,
  consistencyPointsFor,
  workAwardKey,
  workTopUpKey,
  workTopUpKeyPrefix,
} from './constants/points.js';
import type { MeasuredWorkAwardInput, PointsAwardResult } from './types/points-award.js';

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: unknown }).code === 'P2002'
  );
}

/**
 * General points for measured workouts. Catalog challenge rewards stay with
 * non-workout completions; this service owns work and once-a-day consistency.
 */
@Injectable()
export class PointsAwardService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {}

  async awardMeasuredWork(input: MeasuredWorkAwardInput): Promise<PointsAwardResult> {
    let pointsAwarded = 0;

    if (isWorkoutMetric(input.metric) && isSensorWorkSource(input.source)) {
      pointsAwarded += await this.awardWork(input);
    }

    if (input.streak?.advanced && isSensorWorkSource(input.source)) {
      pointsAwarded += await this.awardConsistency(input);
    }

    const profile = await this.prisma.userProfile.upsert({
      where: { userId: input.userId },
      create: { userId: input.userId },
      update: {},
    });

    return { pointsAwarded, pointsBalance: profile.pointsBalance };
  }

  private async awardWork(input: MeasuredWorkAwardInput): Promise<number> {
    const amount = measuredWorkAmount(input);
    const workPoints = workPointsFor(input);
    const workKey = workAwardKey(input.userId, input.sessionId);
    const existingWork = await this.prisma.pointLedgerEntry.findUnique({
      where: { idempotencyKey: workKey },
    });

    if (!existingWork) {
      if (workPoints <= 0) {
        return 0;
      }

      return this.writeAward({
        userId: input.userId,
        delta: workPoints,
        reason: `Work: ${input.metric}`,
        idempotencyKey: workKey,
        userChallengeId: input.userChallengeId ?? null,
      });
    }

    const topUps = await this.prisma.pointLedgerEntry.findMany({
      where: {
        userId: input.userId,
        idempotencyKey: { startsWith: workTopUpKeyPrefix(input.userId, input.sessionId) },
      },
      select: { delta: true },
    });
    const alreadyPaid =
      existingWork.delta + topUps.reduce((total, entry) => total + entry.delta, 0);
    const topUpPoints = workPoints - alreadyPaid;
    if (topUpPoints <= 0 || amount <= 0) {
      return 0;
    }

    return this.writeAward({
      userId: input.userId,
      delta: topUpPoints,
      reason: `Work top-up: ${input.metric}`,
      idempotencyKey: workTopUpKey(input.userId, input.sessionId, amount),
      userChallengeId: input.userChallengeId ?? null,
    });
  }

  private async awardConsistency(input: MeasuredWorkAwardInput): Promise<number> {
    const streak = input.streak;
    if (!streak) {
      return 0;
    }

    const delta = consistencyPointsFor(streak);
    return this.writeAward({
      userId: input.userId,
      delta,
      reason: 'Showed up',
      idempotencyKey: consistencyAwardKey(input.userId, streak.dayKey),
      userChallengeId: input.userChallengeId ?? null,
    });
  }

  private async writeAward(input: {
    userId: string;
    delta: number;
    reason: string;
    idempotencyKey: string;
    userChallengeId: string | null;
  }): Promise<number> {
    if (input.delta <= 0) {
      return 0;
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.pointLedgerEntry.create({
          data: {
            userId: input.userId,
            delta: input.delta,
            reason: input.reason,
            idempotencyKey: input.idempotencyKey,
            userChallengeId: input.userChallengeId,
          },
        });
        await tx.userProfile.upsert({
          where: { userId: input.userId },
          create: { userId: input.userId, pointsBalance: input.delta },
          update: { pointsBalance: { increment: input.delta } },
        });
      });
      return input.delta;
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return 0;
      }
      throw error;
    }
  }
}
