import type { PrismaClient } from '@product/db';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../../../load-env.js';
import { createTestPrismaClient, resetDatabase } from '../../../../../test/integration-db.js';
import { StreakService } from '../../../user/streak/index.js';
import { ReminderContextLoaderService } from '../copy/reminder-context-loader.service.js';
import { EngagementPolicyService } from '../policy/engagement-policy.service.js';
import { QuietChallengesService } from '../policy/quiet-challenges.service.js';
import type { EngagementSendInput } from '../types/engagement-push.js';
import { CadencePushService } from './cadence-push.service.js';
import { ReminderDispatcherService } from './reminder-dispatcher.service.js';
import { ReminderRunService } from './reminder-run.service.js';
import { StreakAndQuietDispatcherService } from './streak-and-quiet-dispatcher.service.js';

const USER_ID = 'u-reminders';

let prisma: PrismaClient;
let runner: ReminderRunService;
let sent: Array<{ at: string; source: string; title: string; data: Record<string, string> }>;
let clock: Date;

beforeAll(() => {
  prisma = createTestPrismaClient();
});

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await resetDatabase(prisma);
  sent = [];
  // Records the push and its log row, as the real delivery does.
  const delivery = {
    send: vi.fn(async (input: EngagementSendInput) => {
      for (const push of input.pushes) {
        sent.push({
          at: clock.toISOString().slice(0, 16),
          source: input.source,
          title: push.title,
          data: push.data,
        });
        await prisma.engagementDelivery.create({
          data: {
            userId: push.userId,
            source: input.source,
            audience: input.audience,
            title: push.title,
            body: push.body,
            templateKey: push.templateKey ?? input.source,
            sentAt: clock,
          },
        });
      }
      const userIds = input.pushes.map((push) => push.userId);
      return {
        sentCount: userIds.length,
        messageCount: userIds.length,
        usersWithDevice: userIds,
        usersWithoutDevice: [],
        deliveryIdsByUserId: {},
      };
    }),
  };
  const policy = new EngagementPolicyService(prisma);
  const quiet = new QuietChallengesService(prisma);
  runner = new ReminderRunService(
    new ReminderDispatcherService(
      prisma,
      delivery as never,
      policy,
      new ReminderContextLoaderService(prisma),
      quiet,
    ),
    new StreakAndQuietDispatcherService(
      prisma,
      quiet,
      new CadencePushService(prisma, delivery as never, policy),
    ),
  );

  await prisma.user.create({
    data: {
      id: USER_ID,
      name: 'Ada',
      email: 'reminders@example.com',
      updatedAt: new Date(),
      profile: { create: { timeZone: 'UTC', reminderEnabled: true } },
    },
  });
});

async function runAt(...times: string[]) {
  for (const time of times) {
    clock = new Date(`${time}:00.000Z`);
    await runner.run(clock);
  }
}

async function enroll(slug: string, metric: 'pushups' | 'squats', since: string) {
  const challenge = await prisma.challenge.create({
    data: {
      slug,
      title: slug,
      description: slug,
      category: 'general',
      deviceMetric: metric,
      rewardPoints: 10,
    },
  });
  await prisma.challengeEnrollment.create({
    data: {
      userId: USER_ID,
      challengeId: challenge.id,
      frequency: 'daily',
      createdAt: new Date(since),
      enrolledAt: new Date(since),
    },
  });
  return challenge.id;
}

async function didSet(metric: 'pushups' | 'squats', at: string) {
  await prisma.deviceActivityLog.create({
    data: { userId: USER_ID, source: 'in_app_pose', metric, count: 10, createdAt: new Date(at) },
  });
}

describe('weekly streak reminders', () => {
  it('sends the offer once and lets it replace the morning slot', async () => {
    await enroll('push-ups', 'pushups', '2027-01-04T00:00:00Z');
    const streak = new StreakService(prisma);
    for (const day of ['2027-01-04', '2027-01-06', '2027-01-08', '2027-01-12', '2027-01-15']) {
      await streak.recordActiveDay(USER_ID, prisma, new Date(`${day}T10:00:00Z`));
    }

    await runAt('2027-01-18T08:00', '2027-01-18T08:01', '2027-01-18T08:09');

    expect(sent).toEqual([
      {
        at: '2027-01-18T08:00',
        source: 'week_streak',
        title: 'Your streak can carry on',
        data: { destination: 'streak_recovery' },
      },
    ]);
  });
});

describe('an activity left alone', () => {
  it('stops its daily reminders, asks once, and leaves the others running', async () => {
    const squats = await enroll('squats', 'squats', '2027-01-01T00:00:00Z');
    await enroll('push-ups', 'pushups', '2027-01-01T00:00:00Z');
    await didSet('pushups', '2027-01-15T07:00:00Z');

    await runAt('2027-01-15T17:00', '2027-01-15T17:05', '2027-01-15T19:00', '2027-01-16T17:00');

    expect(sent.map((push) => [push.at, push.source])).toEqual([
      ['2027-01-15T17:00', 'quiet_challenge'],
      ['2027-01-15T19:00', 'habit_slot'],
    ]);
    expect(sent[0]).toMatchObject({
      title: 'Still want squats?',
      data: { destination: 'quiet_challenge', challengeId: squats, weeks: '2' },
    });
    expect(sent[1]?.data.challengeId).not.toBe(squats);
  });

  it('goes almost silent for someone who stopped everything', async () => {
    await enroll('squats', 'squats', '2027-01-01T00:00:00Z');
    await enroll('push-ups', 'pushups', '2027-01-01T00:00:00Z');

    for (let day = 15; day <= 31; day += 1) {
      await runAt(`2027-01-${day}T08:00`, `2027-01-${day}T14:00`, `2027-01-${day}T17:00`, `2027-01-${day}T19:00`);
    }

    expect(sent.map((push) => push.at)).toEqual([
      '2027-01-15T17:00',
      '2027-01-22T17:00',
      '2027-01-29T17:00',
    ]);
    expect(sent.some((push) => push.data.destination === 'quiet_challenge')).toBe(false);
  });
});
