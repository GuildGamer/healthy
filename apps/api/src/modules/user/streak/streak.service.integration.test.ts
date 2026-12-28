import type { PrismaClient } from '@product/db';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import '../../../load-env.js';
import { createTestPrismaClient, resetDatabase } from '../../../../test/integration-db.js';
import {
  loadWeekStreaks,
  WEEK_STREAK_PROFILE_SELECT,
} from '../../../shared/streak/load-week-streaks.js';
import { StreakService } from './streak.service.js';

const USER_ID = 'u-streak';

let prisma: PrismaClient;
let streak: StreakService;

beforeAll(() => {
  prisma = createTestPrismaClient();
  streak = new StreakService(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await resetDatabase(prisma);
  await prisma.user.create({
    data: {
      id: USER_ID,
      name: 'Ada',
      email: 'streak@example.com',
      updatedAt: new Date(),
      profile: { create: { timeZone: 'Africa/Lagos' } },
    },
  });
});

function noonOn(dayKey: string): Date {
  return new Date(`${dayKey}T11:00:00.000Z`);
}

async function statusOn(dayKey: string) {
  const profile = await prisma.userProfile.findUniqueOrThrow({
    where: { userId: USER_ID },
    select: { userId: true, ...WEEK_STREAK_PROFILE_SELECT },
  });
  return (await loadWeekStreaks(prisma, [profile], noonOn(dayKey))).get(USER_ID);
}

describe('a short week, end to end', () => {
  it('is offered, then filled by the next activity', async () => {
    for (const day of ['2027-01-04', '2027-01-06', '2027-01-08', '2027-01-12', '2027-01-15']) {
      await streak.recordActiveDay(USER_ID, prisma, noonOn(day));
    }

    expect(await statusOn('2027-01-18')).toMatchObject({
      weeks: 1,
      recoveriesLeft: 2,
      offer: { weekKey: '2027-01-11', missingDays: 1 },
      lastWeekActiveDayKeys: ['2027-01-12', '2027-01-15'],
    });

    await prisma.$transaction((tx) => streak.recordActiveDay(USER_ID, tx, noonOn('2027-01-18')));
    await streak.recordActiveDay(USER_ID, prisma, noonOn('2027-01-18'));

    expect(await statusOn('2027-01-18')).toMatchObject({
      weeks: 1,
      recoveriesLeft: 1,
      offer: null,
      recovered: { weekKey: '2027-01-11', days: 1, usedDayKey: '2027-01-18' },
      activeDayKeys: ['2027-01-18'],
    });
    expect(await prisma.streakRecovery.count()).toBe(1);
  });

  it('is gone a week later', async () => {
    for (const day of ['2027-01-04', '2027-01-06', '2027-01-08', '2027-01-12', '2027-01-15']) {
      await streak.recordActiveDay(USER_ID, prisma, noonOn(day));
    }

    expect(await statusOn('2027-01-25')).toMatchObject({ weeks: 0, bestWeeks: 1, offer: null });
  });
});
