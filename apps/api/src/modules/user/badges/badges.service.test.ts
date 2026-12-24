import { ORPCError } from '@orpc/server';
import { badgeDefinitionById } from '@product/contract';
import { describe, expect, it, vi } from 'vitest';
import { BadgesService } from './badges.service.js';

const user = { id: 'u1', email: 'ada@example.com', name: 'Ada' };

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
          pendingEvent({ id: 'common', badgeId: 'first_rep', level: 0 }),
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
