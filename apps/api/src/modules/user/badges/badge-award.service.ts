import { Inject, Injectable, Logger } from '@nestjs/common';
import { isBadgeActive } from '@product/contract';
import type { PrismaClient } from '@product/db';
import { dayKeyFor } from '../../../shared/utils/day-key.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import {
  awardsForCameraSet,
  awardsForDeckDay,
  awardsForMatchSettled,
  awardsForStreak,
} from './rules/evaluate.js';
import {
  dailyDeckCleared,
  loadCameraSetHistory,
  loadDeckDayHistory,
  loadMatchSettledHistory,
  loadStreakHistory,
  loadTimeZone,
} from './badge-history.js';
import type {
  AwardIntent,
  AwardSource,
  CameraSetFact,
  DeckDayFact,
  MatchAttemptFact,
  MatchSettledFact,
  BadgeFact,
  StreakFact,
} from './types/badge-award.js';

@Injectable()
export class BadgeAwardService {
  private readonly logger = new Logger(BadgeAwardService.name);

  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {}

  /**
   * Awards from a fact that already committed. Safe to retry: the event
   * unique key drops a second write of the same source.
   */
  async evaluate(
    userId: string,
    fact: BadgeFact,
    options: { seenAt?: Date } = {},
  ): Promise<void> {
    // Retired badges keep their rules but are never handed out.
    const intents = (await this.intentsFor(userId, fact)).filter((intent) =>
      isBadgeActive(intent.badgeId),
    );
    if (intents.length === 0) {
      return;
    }

    await this.persist(userId, sourceFor(fact), intents, options.seenAt ?? null);
  }

  /** Same as evaluate, but a failure never undoes the activity that earned it. */
  async evaluateQuiet(userId: string, fact: BadgeFact): Promise<void> {
    try {
      await this.evaluate(userId, fact);
    } catch (error) {
      this.logger.error(`Could not award badges for ${fact.kind} ${userId}`, error);
    }
  }

  async evaluateSettledMatch(matchId: string): Promise<void> {
    const participants = await this.prisma.matchParticipant.findMany({
      where: { matchId, acceptedAt: { not: null } },
      select: { userId: true },
    });

    for (const participant of participants) {
      await this.evaluateQuiet(participant.userId, { kind: 'match_settled', matchId });
    }
  }

  async evaluateDeckDayIfCleared(userId: string, at: Date): Promise<void> {
    const timeZone = await loadTimeZone(this.prisma, userId);
    const dayKey = dayKeyFor(timeZone, at);
    const cleared = await dailyDeckCleared(this.prisma, userId, dayKey);
    if (!cleared) {
      return;
    }

    await this.evaluateQuiet(userId, {
      kind: 'deck_day',
      sourceId: dayKey,
      dayKey,
    });
  }

  private async intentsFor(userId: string, fact: BadgeFact): Promise<AwardIntent[]> {
    switch (fact.kind) {
      case 'camera_set':
        return awardsForCameraSet(fact, await loadCameraSetHistory(this.prisma, userId, fact));
      case 'match_attempt':
        // Contest attempts no longer award badges on their own; settling the contest does.
        return [];
      case 'match_settled': {
        const history = await loadMatchSettledHistory(this.prisma, userId, fact);
        return history ? awardsForMatchSettled(history) : [];
      }
      case 'streak': {
        const loaded = await loadStreakHistory(this.prisma, userId, fact);
        return awardsForStreak(loaded.history, loaded.month);
      }
      case 'deck_day':
        return awardsForDeckDay(await loadDeckDayHistory(this.prisma, userId, fact));
    }
  }

  private async persist(
    userId: string,
    source: AwardSource,
    intents: readonly AwardIntent[],
    seenAt: Date | null,
  ): Promise<void> {
    const earnedAt = new Date();

    for (const intent of intents) {
      await this.persistIntent(userId, source, intent, earnedAt, seenAt);
    }
  }

  private async persistIntent(
    userId: string,
    source: AwardSource,
    intent: AwardIntent,
    earnedAt: Date,
    seenAt: Date | null,
  ): Promise<void> {
    const announceExists = await this.prisma.badgeAwardEvent.findUnique({
      where: {
        userId_badgeId_level_sourceId: {
          userId,
          badgeId: intent.badgeId,
          level: intent.announceLevel,
          sourceId: source.sourceId,
        },
      },
      select: { id: true },
    });
    if (announceExists) {
      return;
    }

    const existing = await this.prisma.badgeAward.findUnique({
      where: { userId_badgeId: { userId, badgeId: intent.badgeId } },
    });

    if (!existing) {
      await this.prisma.badgeAward.create({
        data: {
          userId,
          badgeId: intent.badgeId,
          level: intent.persistLevel,
          count: 1,
          firstEarnedAt: earnedAt,
          lastEarnedAt: earnedAt,
        },
      });
    } else {
      await this.prisma.badgeAward.update({
        where: { userId_badgeId: { userId, badgeId: intent.badgeId } },
        data: {
          level: Math.max(existing.level, intent.persistLevel),
          count: intent.incrementCount ? existing.count + 1 : existing.count,
          lastEarnedAt: earnedAt,
        },
      });
    }

    for (const level of intent.eventLevels) {
      const isAnnounce = level === intent.announceLevel;
      await this.prisma.badgeAwardEvent.upsert({
        where: {
          userId_badgeId_level_sourceId: {
            userId,
            badgeId: intent.badgeId,
            level,
            sourceId: source.sourceId,
          },
        },
        create: {
          userId,
          badgeId: intent.badgeId,
          level,
          sourceKind: source.sourceKind,
          sourceId: source.sourceId,
          proofClipId: source.proofClipId,
          seenAt: isAnnounce ? seenAt : (seenAt ?? earnedAt),
        },
        update: {},
      });
    }
  }
}

function sourceFor(fact: BadgeFact): AwardSource {
  switch (fact.kind) {
    case 'camera_set':
      return {
        sourceKind: fact.sourceKind,
        sourceId: fact.sourceId,
        proofClipId: fact.proofClipId,
      };
    case 'match_attempt':
      return {
        sourceKind: 'match_attempt',
        sourceId: fact.matchId,
        proofClipId: fact.proofClipId,
      };
    case 'match_settled':
      return { sourceKind: 'match_settled', sourceId: fact.matchId, proofClipId: null };
    case 'streak':
      return { sourceKind: 'streak', sourceId: fact.sourceId, proofClipId: null };
    case 'deck_day':
      return { sourceKind: 'deck_day', sourceId: fact.sourceId, proofClipId: null };
  }
}

export type { CameraSetFact, DeckDayFact, MatchAttemptFact, MatchSettledFact, StreakFact };
