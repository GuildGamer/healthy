import { describe, expect, it, vi } from 'vitest';
import { consistencyPointsFor } from './constants/points.js';
import { PointsAwardService } from './points-award.service.js';

type LedgerRow = { idempotencyKey: string; delta: number };

function createPrismaMock(options: { existing?: LedgerRow[]; pointsBalance?: number } = {}) {
  const rows = [...(options.existing ?? [])];
  let pointsBalance = options.pointsBalance ?? 0;

  return {
    pointLedgerEntry: {
      findUnique: vi.fn(async ({ where }: { where: { idempotencyKey: string } }) => {
        return rows.find((row) => row.idempotencyKey === where.idempotencyKey) ?? null;
      }),
      findMany: vi.fn(
        async ({
          where,
        }: {
          where: { userId: string; idempotencyKey: { startsWith: string } };
        }) => {
          return rows
            .filter((row) => row.idempotencyKey.startsWith(where.idempotencyKey.startsWith))
            .map((row) => ({ delta: row.delta }));
        },
      ),
      create: vi.fn(async ({ data }: { data: LedgerRow }) => {
        if (rows.some((row) => row.idempotencyKey === data.idempotencyKey)) {
          const error = new Error('unique');
          (error as { code?: string }).code = 'P2002';
          throw error;
        }
        rows.push({ idempotencyKey: data.idempotencyKey, delta: data.delta });
        return data;
      }),
    },
    userProfile: {
      upsert: vi.fn(async ({ update, create }: { update: { pointsBalance?: { increment: number } }; create: { pointsBalance?: number } }) => {
        if (update.pointsBalance?.increment) {
          pointsBalance += update.pointsBalance.increment;
        } else if (typeof create.pointsBalance === 'number' && pointsBalance === 0) {
          pointsBalance = create.pointsBalance;
        }
        return { userId: 'u1', pointsBalance };
      }),
    },
    $transaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) =>
      callback({
        pointLedgerEntry: {
          create: async ({ data }: { data: LedgerRow }) => {
            if (rows.some((row) => row.idempotencyKey === data.idempotencyKey)) {
              const error = new Error('unique');
              (error as { code?: string }).code = 'P2002';
              throw error;
            }
            rows.push({ idempotencyKey: data.idempotencyKey, delta: data.delta });
            return data;
          },
        },
        userProfile: {
          upsert: async ({
            update,
            create,
          }: {
            update: { pointsBalance?: { increment: number } };
            create: { pointsBalance?: number };
          }) => {
            if (update.pointsBalance?.increment) {
              pointsBalance += update.pointsBalance.increment;
            } else if (typeof create.pointsBalance === 'number' && pointsBalance === 0) {
              pointsBalance = create.pointsBalance;
            }
            return { userId: 'u1', pointsBalance };
          },
        },
      }),
    ),
    rows,
  };
}

describe('consistencyPointsFor', () => {
  it('pays showing up, a capped streak bonus, and the week finish', () => {
    expect(consistencyPointsFor({ currentStreakDays: 1, weekCompleted: false })).toBe(30);
    expect(consistencyPointsFor({ currentStreakDays: 10, weekCompleted: false })).toBe(65);
    expect(consistencyPointsFor({ currentStreakDays: 1, weekCompleted: true })).toBe(60);
  });
});

describe('PointsAwardService.awardMeasuredWork', () => {
  it('pays work points for a sensor set and consistency when the day advances', async () => {
    const prisma = createPrismaMock();
    const service = new PointsAwardService(prisma as never);

    const result = await service.awardMeasuredWork({
      userId: 'u1',
      sessionId: 'set-1',
      metric: 'pushups',
      source: 'in_app_pose',
      count: 5,
      durationSeconds: 20,
      streak: {
        advanced: true,
        currentStreakDays: 1,
        weekCompleted: false,
        dayKey: '2026-10-22',
      },
    });

    expect(result.pointsAwarded).toBe(180);
    expect(prisma.rows.map((row) => row.delta).sort((left, right) => left - right)).toEqual([
      30, 150,
    ]);
  });

  it('pays nothing for a hand-confirmed walk, including consistency', async () => {
    const prisma = createPrismaMock();
    const service = new PointsAwardService(prisma as never);

    await expect(
      service.awardMeasuredWork({
        userId: 'u1',
        sessionId: 'walk-manual',
        metric: 'walk',
        source: 'manual',
        durationSeconds: 600,
        streak: {
          advanced: true,
          currentStreakDays: 1,
          weekCompleted: false,
          dayKey: '2026-10-22',
        },
      }),
    ).resolves.toMatchObject({ pointsAwarded: 0 });
  });

  it('does not pay the same session twice, and tops up a longer walk', async () => {
    const prisma = createPrismaMock();
    const service = new PointsAwardService(prisma as never);
    const walk = {
      userId: 'u1',
      sessionId: 'walk-1',
      metric: 'walk',
      source: 'in_app_gps',
    };

    await expect(
      service.awardMeasuredWork({ ...walk, durationSeconds: 252 }),
    ).resolves.toMatchObject({ pointsAwarded: 60 });
    await expect(
      service.awardMeasuredWork({ ...walk, durationSeconds: 252 }),
    ).resolves.toMatchObject({ pointsAwarded: 0 });
    await expect(
      service.awardMeasuredWork({ ...walk, durationSeconds: 640 }),
    ).resolves.toMatchObject({ pointsAwarded: 90 });
  });

  it('pays a walk under one minute nothing for work', async () => {
    const prisma = createPrismaMock();
    const service = new PointsAwardService(prisma as never);

    await expect(
      service.awardMeasuredWork({
        userId: 'u1',
        sessionId: 'walk-short',
        metric: 'walk',
        source: 'in_app_gps',
        durationSeconds: 40,
      }),
    ).resolves.toMatchObject({ pointsAwarded: 0 });
  });
});
