import { ORPCError } from '@orpc/server';
import { badgeDefinitionById } from '@product/contract';
import { describe, expect, it, vi } from 'vitest';
import { BadgesService } from './badges.service.js';

const user = { id: 'u1', email: 'ada@example.com', name: 'Ada' };

function detailPrisma(input: { badgeId: string; level: number | null }) {
  const heldLevel = input.level ?? 0;
  const award =
    input.level === null
      ? null
      : {
          level: input.level,
          count: 1,
          firstEarnedAt: new Date('2026-11-28T10:00:00.000Z'),
        };

  return {
    badgeAward: {
      findUnique: vi.fn(async () => award),
    },
    badgeAwardEvent: {
      findMany: vi.fn(async () => []),
    },
    deviceActivityLog: {
      findMany: vi.fn(async () => []),
    },
    userActiveDay: { count: vi.fn(async () => 0) },
    userProfile: {
      findUnique: vi.fn(async () => ({
        timeZone: 'UTC',
        currentStreakDays: 0,
        bestStreakDays: 0,
      })),
    },
    match: {
      findMany: vi.fn(async () => []),
    },
    badgeStat: {
      findUnique: vi.fn(async ({ where }: { where: { badgeId_level: { level: number } } }) => {
        const level = where.badgeId_level.level;
        if (level === heldLevel) {
          return { holders: 120, activeMembers: 1_000 };
        }

        if (level === heldLevel + 1) {
          const holders = level === 1 ? 80 : level === 2 ? 40 : 10;
          return { holders, activeMembers: 1_000 };
        }

        return null;
      }),
    },
  };
}

function pendingEvent(overrides: Record<string, unknown> = {}) {
  return {
    id: 'evt-1',
    badgeId: 'pushup_power',
    level: 3,
    sourceKind: 'practice_set',
    sourceId: 'set-1',
    proofClipId: null,
    createdAt: new Date('2026-12-17T10:00:00.000Z'),
    ...overrides,
  };
}

describe('BadgesService.pending', () => {
  it('returns unseen events rarest first and hides rarity under 1,000 members', async () => {
    const prisma = {
      badgeAwardEvent: {
        findMany: vi.fn(async () => [
          pendingEvent({ id: 'common', badgeId: 'champion', level: 0 }),
          pendingEvent({ id: 'rare', badgeId: 'pushup_power', level: 3 }),
        ]),
      },
      badgeStat: {
        findUnique: vi.fn(async ({ where }: { where: { badgeId_level: { badgeId: string } } }) => {
          if (where.badgeId_level.badgeId === 'pushup_power') {
            return { holders: 24, activeMembers: 1_000 };
          }

          return { holders: 400, activeMembers: 1_000 };
        }),
      },
    };

    const result = await new BadgesService(prisma as never).pending(user);

    expect(result.events.map((event) => event.id)).toEqual(['rare', 'common']);
    expect(result.events[0]?.rarity?.share).toBe(0.024);
    expect(result.events[0]?.badge).toEqual(badgeDefinitionById('pushup_power'));
  });
});

describe('BadgesService.markSeen', () => {
  it('marks only the caller’s events', async () => {
    const updateMany = vi.fn(async () => ({ count: 1 }));
    const prisma = {
      badgeAwardEvent: {
        findMany: vi.fn(async () => [{ id: 'evt-1' }]),
        updateMany,
      },
    };

    const result = await new BadgesService(prisma as never).markSeen(user, ['evt-1', 'other']);

    expect(result.seenIds).toEqual(['evt-1']);
    expect(updateMany).toHaveBeenCalledWith({
      where: { userId: 'u1', id: { in: ['evt-1'] }, seenAt: null },
      data: { seenAt: expect.any(Date) },
    });
  });
});

describe('BadgesService.detail', () => {
  it('returns nextRarity for not earned, bronze, silver, gold, a badge with no ladder, and a retired one', async () => {
    const cases: Array<{
      badgeId: string;
      level: number | null;
      expectedNextLevel: number | null;
      expectedHolders: number | null;
    }> = [
      { badgeId: 'toughest_rival', level: null, expectedNextLevel: 1, expectedHolders: 80 },
      { badgeId: 'toughest_rival', level: 1, expectedNextLevel: 2, expectedHolders: 40 },
      { badgeId: 'toughest_rival', level: 2, expectedNextLevel: 3, expectedHolders: 10 },
      { badgeId: 'toughest_rival', level: 3, expectedNextLevel: null, expectedHolders: null },
      { badgeId: 'champion', level: 0, expectedNextLevel: null, expectedHolders: null },
      { badgeId: 'pushup_power', level: 1, expectedNextLevel: null, expectedHolders: null },
    ];

    for (const testCase of cases) {
      const prisma = detailPrisma({
        badgeId: testCase.badgeId,
        level: testCase.level,
      });
      const result = await new BadgesService(prisma as never).detail(user, testCase.badgeId);

      if (testCase.expectedNextLevel === null) {
        expect(result.nextRarity).toBeNull();
        expect(prisma.badgeStat.findUnique).toHaveBeenCalledTimes(1);
        continue;
      }

      expect(prisma.badgeStat.findUnique).toHaveBeenCalledWith({
        where: {
          badgeId_level: { badgeId: testCase.badgeId, level: testCase.expectedNextLevel },
        },
        select: { holders: true, activeMembers: true },
      });
      expect(result.nextRarity?.holders).toBe(testCase.expectedHolders);
    }
  });
});

describe('BadgesService.pin', () => {
  it('refuses a badge the member has not earned', async () => {
    const prisma = {
      badgeAward: { findUnique: vi.fn(async () => null) },
    };

    await expect(new BadgesService(prisma as never).pin(user, 'pushup_power')).rejects.toBeInstanceOf(
      ORPCError,
    );
  });

  it('pins a held badge', async () => {
    const update = vi.fn(async () => ({}));
    const prisma = {
      badgeAward: { findUnique: vi.fn(async () => ({ badgeId: 'pushup_power' })) },
      userProfile: { update },
    };

    await expect(new BadgesService(prisma as never).pin(user, 'pushup_power')).resolves.toEqual({
      pinnedBadgeId: 'pushup_power',
    });
    expect(update).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      data: { pinnedBadgeId: 'pushup_power' },
    });
  });
});
