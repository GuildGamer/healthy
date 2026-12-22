import type { PrismaClient } from '@product/db';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import '../../../load-env.js';
import { createTestPrismaClient, resetDatabase } from '../../../../test/integration-db.js';
import { StickerAwardService } from './sticker-award.service.js';

const user = { id: 'u-sticker', email: 'sticker@example.com', name: 'Ada' };

let prisma: PrismaClient;
let awards: StickerAwardService;

beforeAll(() => {
  prisma = createTestPrismaClient();
  awards = new StickerAwardService(prisma);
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

describe('StickerAwardService.evaluate', () => {
  it('awards a camera set once when the same source is saved twice', async () => {
    const log = await prisma.deviceActivityLog.create({
      data: {
        userId: user.id,
        source: 'in_app_pose',
        metric: 'pushups',
        count: 25,
        durationSeconds: 40,
        endedAt: new Date('2026-12-17T12:00:00.000Z'),
        externalId: 'set-1',
      },
    });

    const fact = {
      kind: 'camera_set' as const,
      sourceKind: 'practice_set' as const,
      sourceId: log.id,
      metric: 'pushups',
      source: 'in_app_pose',
      count: 25,
      durationSeconds: 40,
      distanceMeters: 0,
      occurredAt: new Date('2026-12-17T12:00:00.000Z'),
      proofClipId: null,
    };

    await awards.evaluate(user.id, fact);
    await awards.evaluate(user.id, fact);

    const held = await prisma.stickerAward.findMany({ where: { userId: user.id } });
    const events = await prisma.stickerAwardEvent.findMany({ where: { userId: user.id } });

    expect(held.map((row) => row.stickerId).sort()).toEqual(['first_rep', 'pushup_power']);
    expect(held.find((row) => row.stickerId === 'pushup_power')?.level).toBe(1);
    expect(events.filter((row) => row.stickerId === 'pushup_power')).toHaveLength(1);
    expect(events.filter((row) => row.seenAt === null)).toHaveLength(2);
  });
});
