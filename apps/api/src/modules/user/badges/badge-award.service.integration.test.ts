import type { PrismaClient } from '@product/db';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import '../../../load-env.js';
import { createTestPrismaClient, resetDatabase } from '../../../../test/integration-db.js';
import { BadgeAwardService } from './badge-award.service.js';

const user = { id: 'u-badge', email: 'badge@example.com', name: 'Ada' };

let prisma: PrismaClient;
let awards: BadgeAwardService;

beforeAll(() => {
  prisma = createTestPrismaClient();
  awards = new BadgeAwardService(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await resetDatabase(prisma);
  await prisma.user.create({
    data: {
      id: user.id,
      name: user.name,
      email: user.email,
      updatedAt: new Date(),
      profile: { create: { timeZone: 'UTC' } },
    },
  });
});

describe('BadgeAwardService.evaluate', () => {
  it('awards a streak badge once when the same day is evaluated twice', async () => {
    const fact = {
      kind: 'streak' as const,
      sourceId: `${user.id}:2026-12-17`,
      currentStreakDays: 1,
      currentStreakWeeks: 3,
      activeDayCount: 50,
      occurredAt: new Date('2026-12-17T12:00:00.000Z'),
    };

    await awards.evaluate(user.id, fact);
    await awards.evaluate(user.id, fact);

    const held = await prisma.badgeAward.findMany({ where: { userId: user.id } });
    const events = await prisma.badgeAwardEvent.findMany({ where: { userId: user.id } });

    expect(held).toEqual([expect.objectContaining({ badgeId: 'long_game', level: 1, count: 1 })]);
    expect(events).toHaveLength(1);
    expect(events[0]?.seenAt).toBeNull();
  });

  it('never hands out a retired badge', async () => {
    await awards.evaluate(user.id, {
      kind: 'camera_set',
      sourceKind: 'practice_set',
      sourceId: 'set-1',
      metric: 'pushups',
      source: 'in_app_pose',
      count: 100,
      durationSeconds: 60,
      distanceMeters: 0,
      occurredAt: new Date('2026-12-17T12:00:00.000Z'),
      proofClipId: null,
    });

    expect(await prisma.badgeAward.count({ where: { userId: user.id } })).toBe(0);
  });
});
