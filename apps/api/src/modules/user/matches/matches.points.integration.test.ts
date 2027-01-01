import type { PrismaClient } from '@product/db';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../../load-env.js';
import { createTestPrismaClient, resetDatabase } from '../../../../test/integration-db.js';
import { readEnvironment } from '../../shared-modules/config/index.js';
import { CrewsService } from '../crews/index.js';
import { MatchReactionsService } from './match-reactions.service.js';
import { PointsAwardService } from '../points/index.js';
import { StreakService } from '../streak/index.js';
import { MatchesService } from './matches.service.js';

const host = { id: 'host-points', email: 'host@example.com', name: 'Host' };
const guest = { id: 'guest-points', email: 'guest@example.com', name: 'Guest' };

let prisma: PrismaClient;
let matches: MatchesService;

function createMatchesService(client: PrismaClient): MatchesService {
  return new MatchesService(
    client,
    readEnvironment({ WEBSITE_URL: 'https://example.test' }),
    new CrewsService(client),
    { notifySeated: vi.fn() } as never,
    { track: vi.fn().mockResolvedValue({ ok: true }) } as never,
    { notifyHost: vi.fn() } as never,
    { notifyParticipants: vi.fn() } as never,
    new MatchReactionsService(client),
    { notify: vi.fn() } as never,
    new StreakService(client),
    { notifyParticipants: vi.fn() } as never,
    { creditMeasuredActivity: vi.fn(async () => []) } as never,
    undefined,
    new PointsAwardService(client),
  );
}

async function seedPerson(person: typeof host): Promise<void> {
  await prisma.user.create({
    data: {
      id: person.id,
      name: person.name,
      email: person.email,
      updatedAt: new Date(),
      profile: { create: { timeZone: 'UTC' } },
    },
  });
}

beforeAll(() => {
  prisma = createTestPrismaClient();
  matches = createMatchesService(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await resetDatabase(prisma);
  await seedPerson(host);
  await seedPerson(guest);
});

describe('contest sets and general points', () => {
  it('pays an original set once, skips the sibling copy, and ignores a retry', async () => {
    const first = await matches.create(host, {
      window: 'today',
      metric: 'pushups',
      scoringMode: 'cumulative_total',
      dailyScope: 'any_challenge',
    });
    const second = await matches.create(host, {
      window: 'today',
      metric: 'pushups',
      scoringMode: 'best_single',
      dailyScope: 'any_challenge',
    });
    await matches.join(guest, first.match.token);
    await matches.join(guest, second.match.token);

    const payload = {
      matchId: first.match.id,
      count: 5,
      durationSeconds: 20,
      source: 'in_app_pose' as const,
      clientAttemptId: 'guest-set-1',
    };

    const saved = await matches.submitAttempt(guest, payload);
    expect(saved.pointsAwarded).toBe(180);

    const retried = await matches.submitAttempt(guest, payload);
    expect(retried.pointsAwarded).toBe(0);

    await matches.creditPosePractice(guest, {
      metric: 'pushups',
      count: 5,
      durationSeconds: 20,
      source: 'in_app_pose',
      clientAttemptId: 'guest-set-1',
    });

    expect(await prisma.pointLedgerEntry.count({ where: { userId: guest.id } })).toBe(2);
    expect(
      await prisma.pointLedgerEntry.aggregate({
        where: { userId: guest.id },
        _sum: { delta: true },
      }),
    ).toMatchObject({ _sum: { delta: 180 } });
  });
});
