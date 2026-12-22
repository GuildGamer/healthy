import { Inject, Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import {
  stickerDefinitionById,
  type StickerAwardSourceKind,
  type StickerPendingEvent,
  type StickersMarkSeenOutput,
  type StickersPendingOutput,
  type StickersPinOutput,
} from '@product/contract';
import type { PrismaClient } from '@product/db';
import { type AuthenticatedUser, requireUser } from '../../../shared/types/authenticated-user.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import { STICKER_NOT_HELD, STICKER_UNKNOWN } from './errors/stickers.errors.js';
import { rarityFromStat } from './rarity-from-stat.js';

const PENDING_LIMIT = 20;

@Injectable()
export class StickersService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {}

  async pending(currentUser: AuthenticatedUser | null): Promise<StickersPendingOutput> {
    const user = requireUser(currentUser);
    const events = await this.prisma.stickerAwardEvent.findMany({
      where: { userId: user.id, seenAt: null },
      orderBy: { createdAt: 'asc' },
      take: PENDING_LIMIT,
    });

    const mapped = await Promise.all(events.map((event) => this.toPendingEvent(event)));
    const visible = mapped.filter((event): event is StickerPendingEvent => event !== null);

    return { events: rarestFirst(visible) };
  }

  async markSeen(
    currentUser: AuthenticatedUser | null,
    eventIds: readonly string[],
  ): Promise<StickersMarkSeenOutput> {
    const user = requireUser(currentUser);
    const seenAt = new Date();
    const owned = await this.prisma.stickerAwardEvent.findMany({
      where: { userId: user.id, id: { in: [...eventIds] } },
      select: { id: true },
    });
    const seenIds = owned.map((row) => row.id);

    if (seenIds.length > 0) {
      await this.prisma.stickerAwardEvent.updateMany({
        where: { userId: user.id, id: { in: seenIds }, seenAt: null },
        data: { seenAt },
      });
    }

    return { seenIds };
  }

  async pin(
    currentUser: AuthenticatedUser | null,
    stickerId: string | null,
  ): Promise<StickersPinOutput> {
    const user = requireUser(currentUser);

    if (stickerId === null) {
      await this.prisma.userProfile.update({
        where: { userId: user.id },
        data: { pinnedStickerId: null },
      });
      return { pinnedStickerId: null };
    }

    if (!stickerDefinitionById(stickerId)) {
      throw new ORPCError('BAD_REQUEST', { message: STICKER_UNKNOWN });
    }

    const held = await this.prisma.stickerAward.findUnique({
      where: { userId_stickerId: { userId: user.id, stickerId } },
      select: { stickerId: true },
    });

    if (!held) {
      throw new ORPCError('BAD_REQUEST', { message: STICKER_NOT_HELD });
    }

    await this.prisma.userProfile.update({
      where: { userId: user.id },
      data: { pinnedStickerId: stickerId },
    });

    return { pinnedStickerId: stickerId };
  }

  private async toPendingEvent(event: {
    id: string;
    stickerId: string;
    level: number;
    sourceKind: StickerAwardSourceKind;
    sourceId: string;
    proofClipId: string | null;
    createdAt: Date;
  }): Promise<StickerPendingEvent | null> {
    const sticker = stickerDefinitionById(event.stickerId);
    if (!sticker) {
      return null;
    }

    const stat = await this.prisma.stickerStat.findUnique({
      where: { stickerId_level: { stickerId: event.stickerId, level: event.level } },
      select: { holders: true, activeMembers: true },
    });

    return {
      id: event.id,
      stickerId: event.stickerId,
      sticker,
      level: clampLevel(event.level),
      sourceKind: event.sourceKind,
      sourceId: event.sourceId,
      proofClipId: event.proofClipId,
      createdAt: event.createdAt.toISOString(),
      rarity: rarityFromStat(stat),
    };
  }
}

function clampLevel(level: number): 0 | 1 | 2 | 3 {
  if (level === 1 || level === 2 || level === 3) {
    return level;
  }

  return 0;
}

/** Lower share is rarer. Events with no rarity yet sit after the ones that have it. */
function rarestFirst(events: StickerPendingEvent[]): StickerPendingEvent[] {
  return [...events].sort((left, right) => {
    const leftShare = left.rarity?.share ?? Number.POSITIVE_INFINITY;
    const rightShare = right.rarity?.share ?? Number.POSITIVE_INFINITY;
    if (leftShare !== rightShare) {
      return leftShare - rightShare;
    }

    return left.createdAt.localeCompare(right.createdAt);
  });
}
