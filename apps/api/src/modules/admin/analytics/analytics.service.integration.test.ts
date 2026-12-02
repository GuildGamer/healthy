import type { PrismaClient } from '@product/db';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import '../../../load-env.js';
import { createTestPrismaClient, resetDatabase } from '../../../../test/integration-db.js';
import type { AuthenticatedAdmin } from '../../../shared/types/authenticated-admin.js';
import { AdminAnalyticsService } from './analytics.service.js';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const admin: AuthenticatedAdmin = {
  id: 'admin-1',
  email: 'admin@example.com',
  name: 'Admin',
  roles: ['superadmin'],
  isActive: true,
};

let prisma: PrismaClient;
let analytics: AdminAnalyticsService;

async function seedUser(
  id: string,
  createdAt: Date,
  options: { deactivated?: boolean } = {},
): Promise<void> {
  await prisma.user.create({
    data: {
      id,
      name: id,
      email: `${id}@example.com`,
      createdAt,
      updatedAt: createdAt,
      profile: {
        create: {
          deactivatedAt: options.deactivated ? createdAt : null,
        },
      },
    },
  });
}

beforeAll(() => {
  prisma = createTestPrismaClient();
  analytics = new AdminAnalyticsService(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await resetDatabase(prisma);
});

describe('AdminAnalyticsService day-one activation against Postgres', () => {
  it('counts a completion or guest accept inside 24h and ignores hosts, late attempts, and deactivated members', async () => {
    const now = new Date();
    const signedUp = new Date(now.getTime() - 2 * HOUR_MS);
    const insideDay = new Date(signedUp.getTime() + HOUR_MS);
    const outsideDay = new Date(signedUp.getTime() + DAY_MS + HOUR_MS);

    await seedUser('completer', signedUp);
    await seedUser('late-attempt', signedUp);
    await seedUser('host', signedUp);
    await seedUser('guest', signedUp);
    await seedUser('deactivated', signedUp, { deactivated: true });

    const challenge = await prisma.challenge.create({
      data: {
        slug: 'bp-check',
        title: 'Blood pressure',
        description: 'Log a reading',
        category: 'hypertension',
        rewardPoints: 10,
        completionKind: 'vitals_bp',
      },
    });

    await prisma.userChallenge.create({
      data: {
        userId: 'completer',
        challengeId: challenge.id,
        periodKey: '2026-10-20',
        status: 'completed',
        completedAt: insideDay,
      },
    });

    await prisma.match.create({
      data: {
        id: 'm-late',
        hostUserId: 'late-attempt',
        inviteToken: 'token-late',
        metric: 'pushups',
        scoringMode: 'best_single',
        startsAt: signedUp,
        endsAt: new Date(signedUp.getTime() + 7 * DAY_MS),
        participants: {
          create: [{ userId: 'late-attempt', acceptedAt: signedUp }],
        },
        attempts: {
          create: [
            {
              userId: 'late-attempt',
              count: 20,
              durationSeconds: 40,
              clientAttemptId: 'late-1',
              recordedAt: outsideDay,
            },
          ],
        },
      },
    });

    await prisma.match.create({
      data: {
        id: 'm-join',
        hostUserId: 'host',
        inviteToken: 'token-join',
        metric: 'pushups',
        scoringMode: 'best_single',
        startsAt: signedUp,
        endsAt: new Date(signedUp.getTime() + 7 * DAY_MS),
        participants: {
          create: [
            { userId: 'host', acceptedAt: insideDay },
            { userId: 'guest', acceptedAt: insideDay },
          ],
        },
      },
    });

    const overview = await analytics.overview(admin, { days: 28 });

    // Active: completer, late-attempt, host, guest. Activated: completer + guest.
    expect(overview.activationRate).toBe(0.5);
    expect(overview.membersActive).toBe(4);
  });
});
