import { ORPCError } from '@orpc/server';
import { stickerDefinitionById } from '@product/contract';
import { describe, expect, it, vi } from 'vitest';
import { StickersService } from './stickers.service.js';

const user = { id: 'u1', email: 'ada@example.com', name: 'Ada' };

function pendingEvent(overrides: Record<string, unknown> = {}) {
  return {
    id: 'evt-1',
    stickerId: 'pushup_power',
    level: 3,
    sourceKind: 'practice_set',
    sourceId: 'set-1',
    proofClipId: null,
    createdAt: new Date('2026-12-17T10:00:00.000Z'),
    ...overrides,
  };
}

describe('StickersService.pending', () => {
  it('returns unseen events rarest first and hides rarity under 1,000 members', async () => {
    const prisma = {
      stickerAwardEvent: {
        findMany: vi.fn(async () => [
          pendingEvent({ id: 'common', stickerId: 'first_rep', level: 0 }),
          pendingEvent({ id: 'rare', stickerId: 'pushup_power', level: 3 }),
        ]),
      },
      stickerStat: {
        findUnique: vi.fn(async ({ where }: { where: { stickerId_level: { stickerId: string } } }) => {
          if (where.stickerId_level.stickerId === 'pushup_power') {
            return { holders: 24, activeMembers: 1_000 };
          }

          return { holders: 400, activeMembers: 1_000 };
        }),
      },
    };

    const result = await new StickersService(prisma as never).pending(user);

    expect(result.events.map((event) => event.id)).toEqual(['rare', 'common']);
    expect(result.events[0]?.rarity?.share).toBe(0.024);
    expect(result.events[0]?.sticker).toEqual(stickerDefinitionById('pushup_power'));
  });
});

describe('StickersService.markSeen', () => {
  it('marks only the caller’s events', async () => {
    const updateMany = vi.fn(async () => ({ count: 1 }));
    const prisma = {
      stickerAwardEvent: {
        findMany: vi.fn(async () => [{ id: 'evt-1' }]),
        updateMany,
      },
    };

    const result = await new StickersService(prisma as never).markSeen(user, ['evt-1', 'other']);

    expect(result.seenIds).toEqual(['evt-1']);
    expect(updateMany).toHaveBeenCalledWith({
      where: { userId: 'u1', id: { in: ['evt-1'] }, seenAt: null },
      data: { seenAt: expect.any(Date) },
    });
  });
});

describe('StickersService.pin', () => {
  it('refuses a sticker the member has not earned', async () => {
    const prisma = {
      stickerAward: { findUnique: vi.fn(async () => null) },
    };

    await expect(new StickersService(prisma as never).pin(user, 'pushup_power')).rejects.toBeInstanceOf(
      ORPCError,
    );
  });

  it('pins a held sticker', async () => {
    const update = vi.fn(async () => ({}));
    const prisma = {
      stickerAward: { findUnique: vi.fn(async () => ({ stickerId: 'pushup_power' })) },
      userProfile: { update },
    };

    await expect(new StickersService(prisma as never).pin(user, 'pushup_power')).resolves.toEqual({
      pinnedStickerId: 'pushup_power',
    });
    expect(update).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      data: { pinnedStickerId: 'pushup_power' },
    });
  });
});
