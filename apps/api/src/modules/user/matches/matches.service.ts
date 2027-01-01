import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Logger, Optional, forwardRef } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import {
  badgeDefinitionById,
  MATCH_ATTEMPT_MAX_BY_METRIC,
  MATCH_ATTEMPT_SOURCE_BY_METRIC,
  MATCH_PARTICIPANT_CAP,
  isPoseMetric,
  matchContestTitle,
  matchInviteUrl,
  resolveMatchLength,
  type DeviceActivity,
  type ListLiveMatchesOutput,
  type ListMatchMemberActivityOutput,
  type ListMyMatchesOutput,
  type MatchBoard,
  type MatchListItem,
  type MatchMetric,
  type MatchPreview,
  type MatchReactionReceived,
  type MatchReactionSent,
  type MatchScoringMode,
  type MatchWeekly,
  type MatchWeekPodiums,
  type PastGroupsSummaryOutput,
  type ReactToMatchMemberInput,
  type SubmitMatchAttemptInput,
} from '@product/contract';
import type { DeviceActivitySource, DeviceMetric, PrismaClient } from '@product/db';
import { type AuthenticatedUser, requireUser } from '../../../shared/types/authenticated-user.js';
import { DEFAULT_TIME_ZONE, dayKeyFor } from '../../../shared/utils/day-key.js';
import { ENVIRONMENT, type Environment } from '../../shared-modules/config/index.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import { AnalyticsService } from '../analytics/index.js';
import { ChallengesService } from '../challenges/challenges.service.js';
import { CrewSeatNotifierService, CrewsService } from '../crews/index.js';
import { BadgeAwardService, streakFact } from '../badges/index.js';
import { PointsAwardService } from '../points/index.js';
import { StreakService } from '../streak/index.js';
import { groupNameFor } from '../../../shared/utils/group-name.js';
import { activityProofClipFrom } from '../../../shared/utils/activity-proof-clip.js';
import { BoardMoveNotifierService } from './board-move-notifier.service.js';
import { InviteAcceptedNotifierService } from './invite-accepted-notifier.service.js';
import { MatchSettledNotifierService } from './match-settled-notifier.service.js';
import type {
  CreateMatchDto,
  CreateMatchInputDto,
  ListMyMatchesDto,
  MatchBoardDto,
  PublicMatchInvitePreviewDto,
} from './dto/match.dto.js';
import {
  MATCH_COUNT_TOO_LARGE,
  MATCH_ENDED,
  MATCH_FULL,
  MATCH_HOST_CANNOT_LEAVE,
  MATCH_INVALID_PARENT,
  MATCH_INVALID_SOURCE_CHALLENGE,
  MATCH_NOT_FOUND,
  MATCH_NOT_HOST,
  MATCH_NOT_OPEN,
  MATCH_NOT_PARTICIPANT,
  MATCH_PERFORMED_AT_INVALID,
  MATCH_PERFORMED_BEFORE_START,
  MATCH_REACTION_NOT_ALLOWED,
  MATCH_SET_AFTER_END,
  MATCH_WRONG_ACTIVITY,
} from './errors/match.errors.js';
import {
  MATCH_LIST_ROSTER_SIZE,
  matchAttemptActivityExternalId,
  matchScopedClientAttemptId,
  withoutMatchAttemptActivityMirror,
} from './constants/match.js';
import { lastMoveFor, rosterFor } from './match-list-item.js';
import { MatchReactionNotifierService } from './match-reaction-notifier.service.js';
import { MatchReactionsService } from './match-reactions.service.js';
import {
  computeMatchHonors,
  primaryHonorTitleFor,
  type HonorAttempt,
} from './match-honors.js';
import { computeStandings, type MatchScoringRules, type StandingEvent } from './match-standings.js';
import { dayStripFor, movedDayKeysByUser } from './match-days.js';
import { doneTodayUserIds } from './match-today.js';
import { createInviteToken } from './match-token.js';
import { matchLengthBounds } from './match-window.js';
import { TARGET_HISTORY_DAYS } from './constants/weekly-rounds.js';
import { weekCountFor, weeklyRoundsFor, weekPodiumsFor } from './weekly-rounds.js';
import type { LoadedMatch } from './types/loaded-match.js';
import type { ReminderContest } from './types/reminder-contest.js';
import type { ScoredMatch } from './types/scored-match.js';

function scoringRulesFor(match: LoadedMatch): MatchScoringRules {
  return { scoringMode: match.scoringMode, metric: match.metric };
}

function pinnedBadgeIdFor(match: LoadedMatch, userId: string): string | null {
  const participant = match.participants.find((row) => row.userId === userId);
  const pinned = participant?.user.profile?.pinnedBadgeId ?? null;
  // A badge cut from the catalogue stops showing next to the name.
  return pinned && badgeDefinitionById(pinned) ? pinned : null;
}

function pinnedBadgeLevelFor(
  match: LoadedMatch,
  userId: string,
  pinnedLevels: ReadonlyMap<string, number>,
): number | null {
  if (!pinnedBadgeIdFor(match, userId)) {
    return null;
  }

  const level = pinnedLevels.get(userId) ?? 0;
  if (level === 1 || level === 2 || level === 3) {
    return level;
  }

  return 0;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Sets that sync later than this after they finished are rejected. */
const PERFORMED_AT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
/** Clock skew allowance for performedAt in the near future. */
const PERFORMED_AT_FUTURE_SKEW_MS = 2 * 60 * 1000;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: unknown }).code === 'P2002'
  );
}

/**
 * When the set finished on the phone, for day and streak. Null when the client
 * did not send one (older apps). Rejects times that are too far ahead or back.
 */
export function resolvePerformedAt(
  performedAt: string | undefined,
  now: Date = new Date(),
): Date | null {
  if (!performedAt) {
    return null;
  }

  const at = new Date(performedAt);
  if (Number.isNaN(at.getTime())) {
    throw new ORPCError('BAD_REQUEST', { message: MATCH_PERFORMED_AT_INVALID });
  }

  const ageMs = now.getTime() - at.getTime();
  if (ageMs < -PERFORMED_AT_FUTURE_SKEW_MS || ageMs > PERFORMED_AT_MAX_AGE_MS) {
    throw new ORPCError('BAD_REQUEST', { message: MATCH_PERFORMED_AT_INVALID });
  }

  return at;
}

/** Scoring and "done today" use when the set was done, falling back to when it landed. */
function attemptOccurredAt(attempt: { performedAt: Date | null; recordedAt: Date }): Date {
  return attempt.performedAt ?? attempt.recordedAt;
}

/**
 * Walk sources a contest will score: every one of them is measured by a
 * sensor. `manual` is absent on purpose — see `loadTrackedWalkEvents`.
 */
const TRACKED_WALK_SOURCES: DeviceActivitySource[] = [
  'in_app_gps',
  'healthkit',
  'health_connect',
  'pedometer',
];

/**
 * The catalog activity a contest metric means. Two enums with the same
 * literals stay two enums: the catalog tracks metrics a group cannot be
 * built on (sleep, weight), so the crossing is written out once here.
 */
const DEVICE_METRIC_BY_MATCH_METRIC: Record<MatchMetric, DeviceMetric> = {
  pushups: 'pushups',
  walk: 'walk',
  squats: 'squats',
  plank: 'plank',
  jumping_jacks: 'jumping_jacks',
  burpees: 'burpees',
  sit_ups: 'sit_ups',
  mountain_climbers: 'mountain_climbers',
  lunges: 'lunges',
};

const matchInclude = {
  hostUser: { include: { profile: true } },
  participants: { include: { user: { include: { profile: true } } } },
  attempts: true,
} as const;

@Injectable()
export class MatchesService {
  private readonly logger = new Logger(MatchesService.name);

  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaClient,
    @Inject(ENVIRONMENT) private readonly environment: Environment,
    private readonly crewsService: CrewsService,
    private readonly crewSeatNotifier: CrewSeatNotifierService,
    private readonly analyticsService: AnalyticsService,
    private readonly inviteAcceptedNotifier: InviteAcceptedNotifierService,
    private readonly boardMoveNotifier: BoardMoveNotifierService,
    private readonly matchReactions: MatchReactionsService,
    private readonly matchReactionNotifier: MatchReactionNotifierService,
    private readonly streak: StreakService,
    private readonly matchSettledNotifier: MatchSettledNotifierService,
    @Inject(forwardRef(() => ChallengesService))
    private readonly challenges: ChallengesService,
    @Optional() private readonly badges?: BadgeAwardService,
    @Optional() private readonly points?: PointsAwardService,
  ) {}

  private trackMatchEvent(
    user: AuthenticatedUser | null,
    name:
      | 'challenge_accepted'
      | 'challenge_recipient_signed_up'
      | 'challenge_completed_by_recipient',
    match: Pick<
      LoadedMatch,
      'id' | 'inviteToken' | 'experimentId' | 'experimentVariantKey' | 'parentMatchId'
    >,
  ): void {
    void this.analyticsService
      .track(user, {
        name,
        properties: {
          matchId: match.id,
          inviteToken: match.inviteToken,
          experimentId: match.experimentId,
          experimentVariantKey: match.experimentVariantKey,
          parentMatchId: match.parentMatchId,
        },
      })
      .catch((error: unknown) => {
        this.logger.error(`Could not track ${name} for match ${match.id}`, error);
      });
  }

  /** Account younger than a day → treat join as invite-driven sign-up. */
  private async isRecentSignUp(userId: string): Promise<boolean> {
    const account = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { createdAt: true },
    });
    if (!account) {
      return false;
    }

    const ageMs = Date.now() - account.createdAt.getTime();
    return ageMs < 24 * 60 * 60 * 1000;
  }

  private inviteUrlFor(token: string): string {
    return matchInviteUrl(this.environment.websiteUrl, token);
  }

  /**
   * Who a saved roster seats, host excluded. The cap counts the host, so a
   * crew can only fill the remaining seats.
   */
  private async crewSeats(hostUserId: string, crewId: string | undefined): Promise<string[]> {
    if (!crewId) {
      return [];
    }

    const memberIds = await this.crewsService.activeMemberIdsForOwner(hostUserId, crewId);

    return memberIds.filter((userId) => userId !== hostUserId).slice(0, MATCH_PARTICIPANT_CAP - 1);
  }

  /**
   * Union of crew seats and explicit people picks, host excluded, capped.
   * Strangers are rejected before this runs.
   */
  private async resolveSeatedUserIds(
    hostUserId: string,
    input: CreateMatchInputDto,
  ): Promise<string[]> {
    const fromCrew = await this.crewSeats(hostUserId, input.crewId);
    const fromPeople = (input.participantUserIds ?? []).filter(
      (userId) => userId !== hostUserId,
    );
    await this.crewsService.assertInviteesAllowed(hostUserId, fromPeople);

    const seated: string[] = [];
    const seen = new Set<string>();
    for (const userId of [...fromPeople, ...fromCrew]) {
      if (seen.has(userId)) {
        continue;
      }
      seen.add(userId);
      seated.push(userId);
      if (seated.length >= MATCH_PARTICIPANT_CAP - 1) {
        break;
      }
    }

    return seated;
  }

  private hostImageFor(match: { hostUser: { image: string | null } }): string | null {
    return match.hostUser.image?.trim() ? match.hostUser.image : null;
  }

  private contestTitleFor(
    match: { title: string | null },
    opponentNames: string[],
  ): string {
    const custom = match.title?.trim();
    if (custom) {
      return custom;
    }

    return matchContestTitle(opponentNames);
  }

  async create(
    currentUser: AuthenticatedUser | null | undefined,
    input: CreateMatchInputDto,
  ): Promise<CreateMatchDto> {
    const user = requireUser(currentUser);
    const now = new Date();
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId: user.id },
    });
    const bounds = matchLengthBounds(
      resolveMatchLength(input),
      profile?.timeZone ?? DEFAULT_TIME_ZONE,
      now,
    );

    const seatedUserIds = await this.resolveSeatedUserIds(user.id, input);
    const seedAttempt = await this.resolveHostSeedAttempt(user.id, input);

    if (input.parentMatchId) {
      await this.assertParentMatchParticipant(user.id, input.parentMatchId);
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const match = await tx.match.create({
        data: {
          hostUserId: user.id,
          inviteToken: createInviteToken(),
          title: input.title?.trim() || null,
          metric: input.metric,
          scoringMode: input.scoringMode,
          dailyScope: input.dailyScope,
          startsAt: bounds.startsAt,
          endsAt: bounds.endsAt,
          crewId: input.crewId ?? null,
          sourceUserChallengeId: input.sourceUserChallengeId ?? null,
          parentMatchId: input.parentMatchId ?? null,
          experimentId: input.experimentId ?? null,
          experimentVariantKey: input.experimentVariantKey ?? null,
        },
      });

      await tx.matchParticipant.create({
        // The host set this up, so they have accepted by definition.
        data: { matchId: match.id, userId: user.id, acceptedAt: now },
      });

      if (seatedUserIds.length > 0) {
        await tx.matchParticipant.createMany({
          // Seated pending: they hold a seat but have not agreed to play.
          data: seatedUserIds.map((userId) => ({
            matchId: match.id,
            userId,
            acceptedAt: null,
          })),
        });
      }

      if (seedAttempt) {
        await tx.matchAttempt.create({
          data: {
            matchId: match.id,
            userId: user.id,
            count: seedAttempt.count,
            durationSeconds: seedAttempt.durationSeconds,
            source: seedAttempt.source,
            clientAttemptId: `seed:${match.id}:${user.id}`,
            recordedAt: now,
          },
        });
      }

      return tx.match.findUniqueOrThrow({
        where: { id: match.id },
        include: matchInclude,
      });
    });

    if (seedAttempt) {
      const seeded = created.attempts.find((attempt) => attempt.userId === user.id);
      if (seeded) {
        await this.awardMatchAttempt(user.id, created.id, seeded, created.metric, {
          count: seeded.count,
          durationSeconds: seeded.durationSeconds,
          source: seeded.source,
        });
      }
    }

    // After the commit, and never fatal: a contest that exists is worth more
    // than a push that landed. A failed send is not retried, because a late
    // "you were added" is worse than none.
    await this.notifySeated(created, seatedUserIds);

    return {
      match: await this.buildBoard(created, user.id),
      invite: {
        token: created.inviteToken,
        url: this.inviteUrlFor(created.inviteToken),
      },
    };
  }

  private async notifySeated(
    match: LoadedMatch,
    seatedUserIds: readonly string[],
  ): Promise<void> {
    try {
      await this.crewSeatNotifier.notifySeated({
        matchId: match.id,
        hostName: groupNameFor(match.hostUser),
        activityNoun: match.metric === 'walk' ? 'walking' : 'push-up',
        userIds: seatedUserIds,
      });
    } catch (error) {
      this.logger.error(`Could not notify crew seats for match ${match.id}`, error);
    }
  }

  /**
   * The person who shared the invite hears that it was accepted. A failed
   * push must not undo the accept.
   */
  private async notifyHostOfAcceptance(match: LoadedMatch, acceptedUserId: string): Promise<void> {
    if (acceptedUserId === match.hostUserId) {
      return;
    }

    const participant = match.participants.find((row) => row.userId === acceptedUserId);

    try {
      await this.inviteAcceptedNotifier.notifyHost({
        matchId: match.id,
        hostUserId: match.hostUserId,
        acceptedUserId,
        acceptedDisplayName: participant
          ? groupNameFor(participant.user)
          : groupNameFor({ id: acceptedUserId }),
      });
    } catch (error) {
      this.logger.error(`Could not notify host of an accepted invite for match ${match.id}`, error);
    }
  }

  async preview(
    currentUser: AuthenticatedUser | null | undefined,
    token: string,
  ): Promise<MatchPreview> {
    const user = requireUser(currentUser);
    const match = await this.loadByToken(token);
    const live = await this.settleIfDue(match);

    return {
      token: live.inviteToken,
      matchId: live.id,
      hostDisplayName: groupNameFor(live.hostUser),
      hostImage: this.hostImageFor(live),
      metric: live.metric,
      scoringMode: live.scoringMode,
      dailyScope: live.dailyScope,
      endsAt: live.endsAt.toISOString(),
      participantCount: live.participants.length,
      participantCap: MATCH_PARTICIPANT_CAP,
      status: live.status,
      alreadyJoined: this.isParticipant(live, user.id),
      viewerIsHost: live.hostUserId === user.id,
      hostScore: this.hostScoreFor(live),
      parentMatchId: live.parentMatchId,
      experimentId: live.experimentId,
      experimentVariantKey: live.experimentVariantKey,
    };
  }

  /**
   * Unauthenticated invite card for the marketing site / deferred install.
   * Skips settlement so a public hit cannot race host settlement side effects.
   * Link-preview bots pass purpose=link_preview so they do not stamp opens.
   */
  async publicPreview(
    token: string,
    purpose: 'open' | 'link_preview' = 'open',
  ): Promise<PublicMatchInvitePreviewDto> {
    const match = await this.loadByToken(token);
    const isLinkPreview = purpose === 'link_preview';

    if (!isLinkPreview && match.firstOpenedAt === null) {
      await this.prisma.match.updateMany({
        where: { id: match.id, firstOpenedAt: null },
        data: { firstOpenedAt: new Date() },
      });
    }

    if (!isLinkPreview) {
      try {
        await this.analyticsService.track(null, {
          name: 'challenge_link_opened',
          properties: {
            matchId: match.id,
            inviteToken: match.inviteToken,
            experimentId: match.experimentId,
            experimentVariantKey: match.experimentVariantKey,
          },
        });
      } catch (error) {
        this.logger.error(`Could not track challenge_link_opened for match ${match.id}`, error);
      }
    }

    return {
      token: match.inviteToken,
      hostDisplayName: groupNameFor(match.hostUser),
      hostImage: this.hostImageFor(match),
      title: match.title?.trim() || null,
      metric: match.metric,
      scoringMode: match.scoringMode,
      hostScore: this.hostScoreFor(match),
      status: match.status,
      endsAt: match.endsAt.toISOString(),
    };
  }

  async join(
    currentUser: AuthenticatedUser | null | undefined,
    token: string,
  ): Promise<MatchBoardDto> {
    const user = requireUser(currentUser);
    const match = await this.settleIfDue(await this.loadByToken(token));

    // Opening an invite for a seat you already hold is how a crew-seated
    // member accepts.
    if (this.isParticipant(match, user.id)) {
      return await this.buildBoard(await this.acceptSeat(match, user.id), user.id);
    }

    this.assertJoinable(match);

    try {
      await this.prisma.$transaction(async (tx) => {
        const seated = await tx.matchParticipant.count({
          where: { matchId: match.id },
        });
        if (seated >= MATCH_PARTICIPANT_CAP) {
          throw new ORPCError('BAD_REQUEST', { message: MATCH_FULL });
        }

        await tx.matchParticipant.create({
          // Arriving by link is itself an acceptance.
          data: { matchId: match.id, userId: user.id, acceptedAt: new Date() },
        });
      });
    } catch (error) {
      if (error instanceof ORPCError) {
        throw error;
      }

      const raced = await this.loadByToken(token);
      if (this.isParticipant(raced, user.id)) {
        return await this.buildBoard(raced, user.id);
      }

      throw new ORPCError('BAD_REQUEST', { message: MATCH_FULL });
    }

    const joined = await this.loadByToken(token);
    this.trackMatchEvent(user, 'challenge_accepted', joined);
    if (await this.isRecentSignUp(user.id)) {
      this.trackMatchEvent(user, 'challenge_recipient_signed_up', joined);
    }
    await this.notifyHostOfAcceptance(joined, user.id);
    return await this.buildBoard(joined, user.id);
  }

  async get(
    currentUser: AuthenticatedUser | null | undefined,
    matchId: string,
  ): Promise<MatchBoardDto> {
    const user = requireUser(currentUser);
    const match = await this.settleIfDue(await this.loadById(matchId));
    this.assertParticipant(match, user.id);
    // Opening the contest is the accept. A crew seat costs the member one tap
    // to decline (ignore the push) and none to take part.
    return await this.buildBoard(await this.acceptSeat(match, user.id), user.id);
  }

  /**
   * One member's sets in this contest. A play target is included only when they
   * posted a proof clip to the group (`postedToGroupAt`). Only-me clips stay out.
   */
  async listMemberActivity(
    currentUser: AuthenticatedUser | null | undefined,
    matchId: string,
    memberUserId: string,
  ): Promise<ListMatchMemberActivityOutput> {
    const user = requireUser(currentUser);
    const match = await this.loadById(matchId);
    this.assertParticipant(match, user.id);

    const member = match.participants.find((row) => row.userId === memberUserId);
    if (!member) {
      throw new ORPCError('NOT_FOUND', { message: MATCH_NOT_FOUND });
    }

    const attempts = await this.prisma.matchAttempt.findMany({
      where: { matchId, userId: memberUserId },
      include: {
        proofClips: {
          where: {
            status: 'ready',
            postedToGroupAt: { not: null },
          },
          orderBy: { postedToGroupAt: 'desc' },
          take: 1,
        },
      },
    });

    attempts.sort((left, right) => {
      const leftAt = (left.performedAt ?? left.recordedAt).getTime();
      const rightAt = (right.performedAt ?? right.recordedAt).getTime();
      return rightAt - leftAt;
    });

    const postedByAttempt = new Map(
      attempts.map((attempt) => [attempt.id, attempt.proofClips[0] ?? null] as const),
    );

    const needsHeal = attempts.filter((attempt) => !postedByAttempt.get(attempt.id));
    if (needsHeal.length > 0) {
      const orphans = await this.prisma.proofClip.findMany({
        where: {
          matchId,
          userId: memberUserId,
          status: 'ready',
          postedToGroupAt: { not: null },
          matchAttemptId: null,
        },
        orderBy: { recordedAt: 'desc' },
      });

      for (const attempt of needsHeal) {
        const when = (attempt.performedAt ?? attempt.recordedAt).getTime();
        let best: (typeof orphans)[number] | null = null;
        let bestDistance = Number.POSITIVE_INFINITY;
        for (const clip of orphans) {
          const clipAt = (clip.recordedAt ?? clip.postedToGroupAt ?? clip.createdAt).getTime();
          const distance = Math.abs(clipAt - when);
          if (distance < bestDistance) {
            best = clip;
            bestDistance = distance;
          }
        }
        if (!best) {
          continue;
        }

        await this.prisma.proofClip.updateMany({
          where: { id: best.id, matchAttemptId: null },
          data: { matchAttemptId: attempt.id },
        });
        postedByAttempt.set(attempt.id, best);
        const orphanIndex = orphans.findIndex((clip) => clip.id === best.id);
        if (orphanIndex >= 0) {
          orphans.splice(orphanIndex, 1);
        }
      }
    }

    return {
      userId: memberUserId,
      displayName: groupNameFor(member.user),
      attempts: attempts.map((attempt) => {
        const when = attempt.performedAt ?? attempt.recordedAt;
        const posted = postedByAttempt.get(attempt.id) ?? null;
        const proofClip = posted
          ? activityProofClipFrom([
              {
                id: posted.id,
                code: posted.code,
                status: posted.status,
                audience: posted.audience,
                postedToGroupAt: posted.postedToGroupAt,
              },
            ])
          : null;
        return {
          attemptId: attempt.id,
          count: attempt.count,
          performedAt: when.toISOString(),
          proofClipId: posted?.id ?? null,
          proofClip,
        };
      }),
    };
  }

  async listMine(currentUser: AuthenticatedUser | null | undefined): Promise<ListMyMatchesDto> {
    const user = requireUser(currentUser);
    const rows = await this.prisma.matchParticipant.findMany({
      where: { userId: user.id },
      include: { match: { include: matchInclude } },
      orderBy: { joinedAt: 'desc' },
    });

    const items = await Promise.all(
      rows.map(async (row) => this.buildListItem(await this.settleIfDue(row.match), user.id)),
    );

    const live: ListMyMatchesOutput['live'] = [];
    const ended: ListMyMatchesOutput['ended'] = [];

    for (const item of items) {
      if (item.status === 'open') {
        live.push(item);
      } else {
        ended.push(item);
      }
    }

    return { live, ended };
  }

  /**
   * Only the groups still being played, for Today's deck. Finished groups are
   * never loaded: scoring them (and their honors) is most of `listMine`'s cost
   * and it grows with every contest the member has ever joined.
   */
  async listLive(
    currentUser: AuthenticatedUser | null | undefined,
  ): Promise<ListMyMatchesOutput['live']> {
    const user = requireUser(currentUser);
    const rows = await this.prisma.matchParticipant.findMany({
      where: { userId: user.id, match: { status: 'open' } },
      include: { match: { include: matchInclude } },
      orderBy: { joinedAt: 'desc' },
    });

    const matches = await Promise.all(rows.map((row) => this.settleIfDue(row.match)));
    const stillOpen = matches.filter((match) => match.status === 'open');

    return Promise.all(stillOpen.map((match) => this.buildListItem(match, user.id)));
  }

  async listLiveForClient(
    currentUser: AuthenticatedUser | null | undefined,
  ): Promise<ListLiveMatchesOutput> {
    return { live: await this.listLive(currentUser) };
  }

  /**
   * Counts for the Past groups row. Ended groups are counted, never loaded
   * or scored, so this stays cheap as the member's history grows.
   */
  async pastSummary(
    currentUser: AuthenticatedUser | null | undefined,
  ): Promise<PastGroupsSummaryOutput> {
    const user = requireUser(currentUser);
    const mine = { participants: { some: { userId: user.id } } };
    const [endedCount, wonCount] = await Promise.all([
      this.prisma.match.count({
        where: { ...mine, status: { not: 'open' } },
      }),
      this.prisma.match.count({
        where: { ...mine, status: 'completed', winnerUserId: user.id },
      }),
    ]);

    return { endedCount, wonCount };
  }

  /**
   * Live contests the member has accepted, with who moved today, for the daily
   * reminder to pick a rival from. A pending seat is never read: the member has
   * not agreed to play, so nothing about the group may be pushed to them.
   */
  async liveContestsForReminders(userId: string, now: Date): Promise<ReminderContest[]> {
    const rows = await this.prisma.matchParticipant.findMany({
      where: {
        userId,
        acceptedAt: { not: null },
        match: { status: 'open', endsAt: { gt: now } },
      },
      include: { match: { include: matchInclude } },
    });

    return Promise.all(
      rows.map(async (row) => {
        const scored = await this.scoreMatch(row.match);
        return {
          item: this.listItemFrom(row.match, userId, scored),
          doneTodayUserIds: scored.doneTodayUserIds,
        };
      }),
    );
  }

  private async buildListItem(match: LoadedMatch, viewerId: string): Promise<MatchListItem> {
    const scored = await this.scoreMatch(match);
    return {
      ...this.listItemFrom(match, viewerId, scored),
      weekly: await this.weeklyFor(match, viewerId, scored.events),
    };
  }

  private listItemFrom(match: LoadedMatch, viewerId: string, scored: ScoredMatch): MatchListItem {
    // The list lights faces but takes no taps, so it never reads reactions.
    const board = this.boardFrom(match, viewerId, scored, new Map());

    return {
      id: board.id,
      title: this.contestTitleFor(
        match,
        board.standings
          .filter((standing) => !standing.isYou)
          .map((standing) => standing.displayName),
      ),
      hostTitle: match.title?.trim() || null,
      metric: board.metric,
      scoringMode: board.scoringMode,
      dailyScope: board.dailyScope,
      endsAt: board.endsAt,
      status: board.status,
      participantCount: board.participantCount,
      yourScore: board.yourScore,
      yourBestCount: board.yourScore,
      yourRank: board.standings.find((standing) => standing.isYou)?.rank ?? null,
      roster: rosterFor(board.standings, MATCH_LIST_ROSTER_SIZE),
      lastMove: lastMoveFor({
        standings: board.standings,
        scoredAtByUser: scored.result.scoredAtByUser,
        timeZone: this.contestTimeZone(match),
        now: new Date(),
      }),
      standings: board.standings,
      yourHonorTitle: primaryHonorTitleFor(scored.honors, viewerId),
    };
  }

  /**
   * A pose set after the daily target still belongs on every open contest that
   * scores that exercise. Streak contests score finished days, so they are
   * skipped. Failures stay quiet: the practice row already saved. Returns the
   * match ids that accepted the set so the client can show contest success.
   * Personal Mine goals were already credited by PracticeService.
   * Practice walks already score walk boards through tracked-walk reads, so
   * this path stays pose-only.
   */
  async creditPosePractice(
    currentUser: AuthenticatedUser | null | undefined,
    input: {
      metric: DeviceMetric;
      count: number;
      durationSeconds: number;
      source: SubmitMatchAttemptInput['source'];
      /** Habit/practice session external id — namespaced per match on write. */
      clientAttemptId: string;
      proofClipId?: string;
    },
  ): Promise<string[]> {
    if (!isPoseMetric(input.metric) || input.count <= 0) {
      return [];
    }

    const user = requireUser(currentUser);
    return this.creditOpenContests(user, {
      metric: input.metric,
      count: input.count,
      durationSeconds: input.durationSeconds,
      source: input.source,
      clientAttemptId: input.clientAttemptId,
      proofClipId: input.proofClipId,
    });
  }

  /**
   * Writes one set onto every open `best_single` / `cumulative_total` group
   * the member has already accepted for that activity. Pending seats stay
   * out. A group that started after the set is skipped. Failures stay quiet
   * so the original save is never undone.
   */
  private async creditOpenContests(
    user: AuthenticatedUser,
    input: {
      metric: MatchMetric;
      count: number;
      durationSeconds: number;
      source: SubmitMatchAttemptInput['source'];
      clientAttemptId: string;
      proofClipId?: string;
      performedAt?: string;
      excludeMatchId?: string;
    },
  ): Promise<string[]> {
    const occurredAt = input.performedAt ? new Date(input.performedAt) : null;
    const open = await this.prisma.match.findMany({
      where: {
        status: 'open',
        metric: input.metric,
        scoringMode: { in: ['best_single', 'cumulative_total'] },
        participants: { some: { userId: user.id, acceptedAt: { not: null } } },
        ...(input.excludeMatchId ? { id: { not: input.excludeMatchId } } : {}),
        ...(occurredAt && !Number.isNaN(occurredAt.getTime())
          ? { startsAt: { lte: occurredAt } }
          : {}),
      },
      select: { id: true },
    });

    const credited: string[] = [];
    for (const match of open) {
      try {
        await this.submitAttempt(
          user,
          {
            matchId: match.id,
            count: input.count,
            durationSeconds: input.durationSeconds,
            source: input.source,
            clientAttemptId: matchScopedClientAttemptId(input.clientAttemptId, match.id),
            ...(input.performedAt ? { performedAt: input.performedAt } : {}),
            ...(input.proofClipId ? { proofClipId: input.proofClipId } : {}),
          },
          { isCreditedCopy: true },
        );
        credited.push(match.id);
      } catch (error) {
        this.logger.warn(
          `Could not credit set to match ${match.id}`,
          error instanceof Error ? error.message : error,
        );
      }
    }

    return credited;
  }

  /**
   * After an original group set is saved (or found on retry), fill in every
   * other matching group. Copies never fan out again.
   */
  private async creditSiblingContests(
    user: AuthenticatedUser,
    match: LoadedMatch,
    input: SubmitMatchAttemptInput,
    clientAttemptId: string,
  ): Promise<void> {
    await this.creditOpenContests(user, {
      metric: match.metric,
      count: input.count,
      durationSeconds: input.durationSeconds,
      source: input.source,
      clientAttemptId,
      performedAt: input.performedAt,
      excludeMatchId: match.id,
    });
  }

  async submitAttempt(
    currentUser: AuthenticatedUser | null | undefined,
    input: SubmitMatchAttemptInput,
    options: { isCreditedCopy?: boolean } = {},
  ): Promise<MatchBoardDto> {
    const isCreditedCopy = options.isCreditedCopy === true;
    const user = requireUser(currentUser);
    const loaded = await this.settleIfDue(await this.loadById(input.matchId));
    this.assertParticipant(loaded, user.id);
    // Logging a set is the strongest form of agreeing to play, so it accepts
    // a pending seat rather than being rejected by it.
    const match = await this.acceptSeat(loaded, user.id);

    if (match.status !== 'open') {
      throw new ORPCError('BAD_REQUEST', { message: MATCH_SET_AFTER_END });
    }

    this.assertAttemptFitsMetric(match.metric, input);

    const performedAt = resolvePerformedAt(input.performedAt);
    if (performedAt && performedAt.getTime() < match.startsAt.getTime()) {
      throw new ORPCError('BAD_REQUEST', { message: MATCH_PERFORMED_BEFORE_START });
    }

    // Older clients omit clientAttemptId; mint one so the unique key still holds.
    const clientAttemptId = input.clientAttemptId ?? `legacy:${randomUUID()}`;
    const attemptInput: SubmitMatchAttemptInput = { ...input, clientAttemptId };

    const existing = await this.prisma.matchAttempt.findUnique({
      where: {
        matchId_userId_clientAttemptId: {
          matchId: match.id,
          userId: user.id,
          clientAttemptId,
        },
      },
    });
    if (existing) {
      // A half-finished earlier try still needs Mine credit; the attempt row
      // already exists so contests are not double-counted.
      if (!isCreditedCopy) {
        await this.applyAttemptTowardPersonalGoals(user, match.metric, existing.id, attemptInput);
      }
      if (input.proofClipId) {
        await this.linkAttemptProofClip(user.id, input.proofClipId, match.id, existing.id);
      }
      if (!isCreditedCopy) {
        await this.creditSiblingContests(user, match, attemptInput, clientAttemptId);
      }
      const retriedPoints = await this.awardOriginalMatchWork(user.id, match.metric, attemptInput, {
        isCreditedCopy,
        streak: null,
      });
      return {
        ...(await this.buildBoard(await this.loadById(match.id), user.id)),
        pointsAwarded: retriedPoints,
      };
    }

    const isRecipient = user.id !== match.hostUserId;
    const priorRecipientAttempts = match.attempts.filter(
      (attempt) => attempt.userId === user.id,
    ).length;

    const scoreBefore = await this.viewerScore(match, user.id);
    const activeAt = performedAt ?? new Date();

    let attempt: { id: string };
    let streak: Awaited<ReturnType<StreakService['recordActiveDay']>>;
    try {
      ({ attempt, streak } = await this.prisma.$transaction(async (tx) => ({
        attempt: await tx.matchAttempt.create({
          data: {
            matchId: match.id,
            userId: user.id,
            count: input.count,
            durationSeconds: input.durationSeconds,
            source: input.source,
            clientAttemptId,
            performedAt,
          },
        }),
        streak: await this.streak.recordActiveDay(user.id, tx, activeAt),
      })));
    } catch (error) {
      if (!isUniqueConstraintError(error)) {
        throw error;
      }
      const raced = await this.prisma.matchAttempt.findUnique({
        where: {
          matchId_userId_clientAttemptId: {
            matchId: match.id,
            userId: user.id,
            clientAttemptId,
          },
        },
      });
      if (raced && !isCreditedCopy) {
        await this.applyAttemptTowardPersonalGoals(user, match.metric, raced.id, attemptInput);
      }
      if (!isCreditedCopy) {
        await this.creditSiblingContests(user, match, attemptInput, clientAttemptId);
      }
      const racedPoints = await this.awardOriginalMatchWork(user.id, match.metric, attemptInput, {
        isCreditedCopy,
        streak: null,
      });
      return {
        ...(await this.buildBoard(await this.loadById(match.id), user.id)),
        pointsAwarded: racedPoints,
      };
    }
    void this.streak.announceMilestone(user.id, streak);
    await this.awardMatchAttempt(user.id, match.id, attempt, match.metric, {
      count: input.count,
      durationSeconds: input.durationSeconds,
      source: input.source,
      proofClipId: input.proofClipId,
      performedAt: activeAt,
      isCreditedCopy,
    });
    if (streak.advanced) {
      await this.badges?.evaluateQuiet(
        user.id,
        streakFact(user.id, streak, activeAt),
      );
    }

    if (isRecipient && priorRecipientAttempts === 0) {
      this.trackMatchEvent(user, 'challenge_completed_by_recipient', match);
    }

    if (!isCreditedCopy) {
      await this.applyAttemptTowardPersonalGoals(user, match.metric, attempt.id, attemptInput);
    }

    if (input.proofClipId) {
      await this.linkAttemptProofClip(user.id, input.proofClipId, match.id, attempt.id);
    }

    const fresh = await this.loadById(match.id);
    const board = await this.buildBoard(fresh, user.id);
    void this.notifyBoardMove(fresh, board, user.id, attempt.id, scoreBefore).catch(
      (error: unknown) => {
        this.logger.error(`Could not notify a board move for match ${match.id}`, error);
      },
    );
    if (!isCreditedCopy) {
      await this.creditSiblingContests(user, match, attemptInput, clientAttemptId);
    }
    const pointsAwarded = await this.awardOriginalMatchWork(user.id, match.metric, attemptInput, {
      isCreditedCopy,
      streak,
    });
    return { ...board, pointsAwarded };
  }

  private async awardOriginalMatchWork(
    userId: string,
    metric: MatchMetric,
    input: SubmitMatchAttemptInput,
    options: {
      isCreditedCopy: boolean;
      streak: Awaited<ReturnType<StreakService['recordActiveDay']>> | null;
    },
  ): Promise<number> {
    if (options.isCreditedCopy || !this.points || !input.clientAttemptId) {
      return 0;
    }

    const award = await this.points.awardMeasuredWork({
      userId,
      sessionId: input.clientAttemptId,
      metric: DEVICE_METRIC_BY_MATCH_METRIC[metric],
      source: input.source,
      count: input.count,
      durationSeconds: input.durationSeconds,
      streak: options.streak,
    });
    return award.pointsAwarded;
  }

  /**
   * Ties the clip that filmed this contest set to the attempt and its mirror
   * activity log, so History and member activity can open it. Quiet when the
   * clip is missing, not owned, or already bound elsewhere.
   */
  private async linkAttemptProofClip(
    userId: string,
    clipId: string,
    matchId: string,
    attemptId: string,
  ): Promise<void> {
    const activityLog = await this.prisma.deviceActivityLog.findUnique({
      where: {
        userId_externalId: {
          userId,
          externalId: matchAttemptActivityExternalId(attemptId),
        },
      },
      select: { id: true },
    });

    await this.prisma.proofClip.updateMany({
      where: {
        id: clipId,
        userId,
        status: { in: ['reserved', 'recorded', 'ready'] },
        OR: [{ matchAttemptId: null }, { matchAttemptId: attemptId }],
      },
      data: {
        matchAttemptId: attemptId,
        matchId,
        ...(activityLog && {
          deviceActivityLogId: activityLog.id,
        }),
      },
    });
  }

  /**
   * Banks the set on Mine progress and finishes any open goal that set already
   * meets. Quiet on failure: the contest attempt is already saved.
   */
  private async applyAttemptTowardPersonalGoals(
    user: AuthenticatedUser,
    metric: MatchMetric,
    attemptId: string,
    input: SubmitMatchAttemptInput,
  ): Promise<void> {
    const activity = this.deviceActivityFromAttempt(metric, attemptId, input);
    try {
      await this.persistMatchActivityLog(user.id, activity);
      await this.challenges.creditMeasuredActivity(user, activity);
    } catch (error) {
      this.logger.warn(
        `Could not apply contest attempt ${attemptId} toward personal goals`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  private deviceActivityFromAttempt(
    metric: MatchMetric,
    attemptId: string,
    input: SubmitMatchAttemptInput,
  ): DeviceActivity {
    const endedAt = input.performedAt ?? new Date().toISOString();
    const endedMs = Date.parse(endedAt);
    const startedAt = Number.isFinite(endedMs)
      ? new Date(endedMs - input.durationSeconds * 1000).toISOString()
      : new Date(Date.now() - input.durationSeconds * 1000).toISOString();
    return {
      // Contest walks use MatchAttemptSource `in_app_walk`; the habit log
      // enum only has `in_app_gps` for the same on-device GPS path.
      source: input.source === 'in_app_walk' ? 'in_app_gps' : 'in_app_pose',
      metric: DEVICE_METRIC_BY_MATCH_METRIC[metric],
      count: input.count,
      durationSeconds: input.durationSeconds,
      startedAt,
      endedAt,
      externalId: matchAttemptActivityExternalId(attemptId),
    };
  }

  private async persistMatchActivityLog(userId: string, activity: DeviceActivity): Promise<void> {
    if (!activity.externalId) {
      return;
    }

    const key = { userId_externalId: { userId, externalId: activity.externalId } };
    const existing = await this.prisma.deviceActivityLog.findUnique({ where: key });
    if (existing?.userChallengeId) {
      return;
    }

    await this.prisma.deviceActivityLog.upsert({
      where: key,
      create: {
        userId,
        userChallengeId: null,
        source: activity.source,
        metric: activity.metric,
        count: activity.count ?? null,
        durationSeconds: activity.durationSeconds ?? null,
        distanceMeters: activity.distanceMeters ?? null,
        startedAt: activity.startedAt ? new Date(activity.startedAt) : null,
        endedAt: activity.endedAt ? new Date(activity.endedAt) : null,
        externalId: activity.externalId,
      },
      update: {
        count: activity.count ?? null,
        durationSeconds: activity.durationSeconds ?? null,
        distanceMeters: activity.distanceMeters ?? null,
        endedAt: activity.endedAt ? new Date(activity.endedAt) : null,
      },
    });
  }

  async cancel(
    currentUser: AuthenticatedUser | null | undefined,
    matchId: string,
  ): Promise<MatchBoardDto> {
    const user = requireUser(currentUser);
    const match = await this.settleIfDue(await this.loadById(matchId));
    this.assertParticipant(match, user.id);

    if (match.hostUserId !== user.id) {
      throw new ORPCError('FORBIDDEN', { message: MATCH_NOT_HOST });
    }

    if (match.status !== 'open') {
      throw new ORPCError('BAD_REQUEST', { message: MATCH_NOT_OPEN });
    }

    const updated = await this.prisma.match.updateMany({
      where: { id: match.id, status: 'open' },
      data: {
        status: 'cancelled',
        settledAt: new Date(),
        winnerUserId: null,
      },
    });

    if (updated.count === 0) {
      throw new ORPCError('BAD_REQUEST', { message: MATCH_NOT_OPEN });
    }

    return await this.buildBoard(await this.loadById(match.id), user.id);
  }

  /**
   * A cheer or a nudge. Which one a tap may be is decided here from the
   * board, never from the client: a cheer for someone done today, a nudge
   * for someone who is not, and nothing for a seat that has not accepted.
   */
  async react(
    currentUser: AuthenticatedUser | null | undefined,
    input: ReactToMatchMemberInput,
  ): Promise<MatchBoardDto> {
    const user = requireUser(currentUser);
    const match = await this.settleIfDue(await this.loadById(input.matchId));
    this.assertParticipant(match, user.id);

    if (match.status !== 'open') {
      throw new ORPCError('BAD_REQUEST', { message: MATCH_NOT_OPEN });
    }

    const scored = await this.scoreMatch(match);
    this.assertReactionAllowed(match, user.id, input, scored.doneTodayUserIds);

    const reaction = { ...input, fromUserId: user.id, dayKey: this.todayKeyFor(match) };
    const isFirstTapToday = await this.matchReactions.record(reaction);

    if (isFirstTapToday) {
      void this.notifyReaction(match, reaction).catch((error: unknown) => {
        this.logger.error(`Could not notify a match reaction for match ${match.id}`, error);
      });
    }

    return await this.buildBoard(match, user.id);
  }

  private assertReactionAllowed(
    match: LoadedMatch,
    fromUserId: string,
    input: ReactToMatchMemberInput,
    doneToday: ReadonlySet<string>,
  ): void {
    const accepted = new Set(this.acceptedUserIds(match));
    const isTargetDone = doneToday.has(input.toUserId);
    const fitsTarget = input.kind === 'cheer' ? isTargetDone : !isTargetDone;
    const isAllowed =
      input.toUserId !== fromUserId &&
      accepted.has(fromUserId) &&
      accepted.has(input.toUserId) &&
      fitsTarget;

    if (!isAllowed) {
      throw new ORPCError('BAD_REQUEST', { message: MATCH_REACTION_NOT_ALLOWED });
    }
  }

  /** After the write, and never fatal: the tap stands even if the push does not land. */
  private async notifyReaction(
    match: LoadedMatch,
    reaction: ReactToMatchMemberInput & { fromUserId: string; dayKey: string },
  ): Promise<void> {
    const sender = match.participants.find((row) => row.userId === reaction.fromUserId);

    try {
      await this.matchReactionNotifier.notify({
        ...reaction,
        senderName: sender
          ? groupNameFor(sender.user)
          : groupNameFor({ id: reaction.fromUserId }),
        group: {
          scoringMode: match.scoringMode,
          metric: match.metric,
          dailyScope: match.dailyScope,
          endsAt: match.endsAt.toISOString(),
        },
      });
    } catch (error) {
      this.logger.error(`Could not notify a reaction in match ${match.id}`, error);
    }
  }

  /**
   * Steps a member out of a live group. Their sets and taps go with them, so
   * the board reads as if they had never joined. The host cancels instead,
   * because a group without its host has nobody to share the link.
   */
  async leave(
    currentUser: AuthenticatedUser | null | undefined,
    matchId: string,
  ): Promise<ListMyMatchesDto> {
    const user = requireUser(currentUser);
    const match = await this.settleIfDue(await this.loadById(matchId));
    this.assertParticipant(match, user.id);

    if (match.hostUserId === user.id) {
      throw new ORPCError('FORBIDDEN', { message: MATCH_HOST_CANNOT_LEAVE });
    }

    if (match.status !== 'open') {
      throw new ORPCError('BAD_REQUEST', { message: MATCH_NOT_OPEN });
    }

    await this.prisma.$transaction([
      this.prisma.matchReaction.deleteMany({
        where: { matchId, OR: [{ fromUserId: user.id }, { toUserId: user.id }] },
      }),
      this.prisma.matchAttempt.deleteMany({ where: { matchId, userId: user.id } }),
      this.prisma.matchParticipant.deleteMany({ where: { matchId, userId: user.id } }),
    ]);

    return await this.listMine(user);
  }

  private async loadByToken(token: string): Promise<LoadedMatch> {
    const match = await this.prisma.match.findUnique({
      where: { inviteToken: token },
      include: matchInclude,
    });

    if (!match) {
      throw new ORPCError('NOT_FOUND', { message: MATCH_NOT_FOUND });
    }

    return match;
  }

  private async loadById(matchId: string): Promise<LoadedMatch> {
    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
      include: matchInclude,
    });

    if (!match) {
      throw new ORPCError('NOT_FOUND', { message: MATCH_NOT_FOUND });
    }

    return match;
  }

  private async settleIfDue(match: LoadedMatch): Promise<LoadedMatch> {
    if (match.status !== 'open' || match.endsAt.getTime() > Date.now()) {
      return match;
    }

    const { winnerUserId } = computeStandings(
      this.standingParticipants(match),
      await this.loadScoringEvents(match),
      scoringRulesFor(match),
    );

    const updated = await this.prisma.match.updateMany({
      where: { id: match.id, status: 'open' },
      data: {
        status: 'completed',
        settledAt: new Date(),
        winnerUserId,
      },
    });

    const settled = await this.loadById(match.id);
    if (updated.count === 1) {
      void this.notifySettled(settled).catch((error: unknown) => {
        this.logger.error(`Could not notify settlement for match ${match.id}`, error);
      });
      void this.badges?.evaluateSettledMatch(match.id);
    }

    return settled;
  }

  /**
   * One push per accepted member when this call settled the contest. Pending
   * seats stay quiet; a failed push never undoes settlement.
   */
  private async notifySettled(match: LoadedMatch): Promise<void> {
    const accepted = match.participants.filter((row) => row.acceptedAt !== null);
    if (accepted.length === 0) {
      return;
    }

    const winner = accepted.find((row) => row.userId === match.winnerUserId);
    const opponentNames = accepted
      .filter((row) => row.userId !== match.hostUserId)
      .map((row) => groupNameFor(row.user));
    const scored = await this.scoreMatch(match);
    const honorTitleByUserId = new Map<string, string>();
    for (const row of accepted) {
      const title = primaryHonorTitleFor(scored.honors, row.userId);
      if (title) {
        honorTitleByUserId.set(row.userId, title);
      }
    }

    await this.matchSettledNotifier.notifyParticipants({
      matchId: match.id,
      contestTitle: this.contestTitleFor(match, opponentNames),
      winnerUserId: match.winnerUserId,
      winnerDisplayName: winner ? groupNameFor(winner.user) : null,
      recipientUserIds: accepted.map((row) => row.userId),
      honorTitleByUserId,
    });
  }

  /**
   * A score is only meaningful in the unit its contest is scored in, so the
   * capture has to match the metric and stay inside that metric's ceiling.
   * Derived from the stored match rather than from anything the client sent.
   */
  private assertAttemptFitsMetric(metric: MatchMetric, input: SubmitMatchAttemptInput): void {
    if (input.source !== MATCH_ATTEMPT_SOURCE_BY_METRIC[metric]) {
      throw new ORPCError('BAD_REQUEST', { message: MATCH_WRONG_ACTIVITY });
    }

    if (input.count > MATCH_ATTEMPT_MAX_BY_METRIC[metric]) {
      throw new ORPCError('BAD_REQUEST', { message: MATCH_COUNT_TOO_LARGE });
    }
  }

  private assertJoinable(match: LoadedMatch): void {
    if (match.status !== 'open') {
      throw new ORPCError('BAD_REQUEST', { message: MATCH_ENDED });
    }

    if (match.participants.length >= MATCH_PARTICIPANT_CAP) {
      throw new ORPCError('BAD_REQUEST', { message: MATCH_FULL });
    }
  }

  /**
   * Marks a pending seat accepted. Idempotent, and a no-op reload-free path
   * for the common case where the viewer accepted long ago.
   */
  private async acceptSeat(match: LoadedMatch, userId: string): Promise<LoadedMatch> {
    const seat = match.participants.find((row) => row.userId === userId);

    if (!seat || seat.acceptedAt !== null) {
      return match;
    }

    const updated = await this.prisma.matchParticipant.updateMany({
      where: { matchId: match.id, userId, acceptedAt: null },
      data: { acceptedAt: new Date() },
    });
    const accepted = await this.loadById(match.id);

    if (updated.count > 0) {
      await this.notifyHostOfAcceptance(accepted, userId);
    }

    return accepted;
  }

  private assertParticipant(match: LoadedMatch, userId: string): void {
    if (!this.isParticipant(match, userId)) {
      throw new ORPCError('FORBIDDEN', { message: MATCH_NOT_PARTICIPANT });
    }
  }

  private isParticipant(match: LoadedMatch, userId: string): boolean {
    return match.participants.some((row) => row.userId === userId);
  }

  private hostScoreFor(match: LoadedMatch): number | null {
    const hostAttempts = match.attempts.filter((attempt) => attempt.userId === match.hostUserId);
    if (hostAttempts.length === 0) {
      return null;
    }

    return hostAttempts.reduce((best, attempt) => Math.max(best, attempt.count), 0);
  }

  private async assertParentMatchParticipant(userId: string, parentMatchId: string): Promise<void> {
    const parent = await this.prisma.match.findUnique({
      where: { id: parentMatchId },
      include: { participants: true },
    });

    if (!parent) {
      throw new ORPCError('BAD_REQUEST', { message: MATCH_INVALID_PARENT });
    }

    const isParticipant = parent.participants.some((row) => row.userId === userId);
    if (!isParticipant) {
      throw new ORPCError('FORBIDDEN', { message: MATCH_INVALID_PARENT });
    }
  }

  /**
   * When the host creates from a finished habit occurrence, seed their first
   * attempt from the verified device activity so the invite already shows a
   * score to beat.
   */
  private async resolveHostSeedAttempt(
    hostUserId: string,
    input: CreateMatchInputDto,
  ): Promise<{
    count: number;
    durationSeconds: number;
    source: (typeof MATCH_ATTEMPT_SOURCE_BY_METRIC)[MatchMetric];
  } | null> {
    if (input.seedCount != null) {
      return {
        count: input.seedCount,
        durationSeconds: 0,
        source: MATCH_ATTEMPT_SOURCE_BY_METRIC[input.metric],
      };
    }

    if (!input.sourceUserChallengeId) {
      return null;
    }

    const occurrence = await this.prisma.userChallenge.findUnique({
      where: { id: input.sourceUserChallengeId },
      include: { deviceActivityLog: true },
    });

    if (!occurrence || occurrence.userId !== hostUserId) {
      throw new ORPCError('BAD_REQUEST', {
        message: MATCH_INVALID_SOURCE_CHALLENGE,
      });
    }

    if (occurrence.status !== 'completed' && occurrence.status !== 'awaiting_evidence') {
      throw new ORPCError('BAD_REQUEST', {
        message: MATCH_INVALID_SOURCE_CHALLENGE,
      });
    }

    const log = occurrence.deviceActivityLog;
    if (!log) {
      throw new ORPCError('BAD_REQUEST', {
        message: MATCH_INVALID_SOURCE_CHALLENGE,
      });
    }

    if (input.metric !== 'walk') {
      const deviceMetric = DEVICE_METRIC_BY_MATCH_METRIC[input.metric];
      if (log.metric !== deviceMetric || log.count == null || log.count <= 0) {
        throw new ORPCError('BAD_REQUEST', {
          message: MATCH_INVALID_SOURCE_CHALLENGE,
        });
      }

      return {
        count: log.count,
        durationSeconds: log.durationSeconds ?? 0,
        source: MATCH_ATTEMPT_SOURCE_BY_METRIC[input.metric],
      };
    }

    if (input.metric === 'walk') {
      const minutes =
        log.count ?? (log.durationSeconds != null ? Math.floor(log.durationSeconds / 60) : null);
      if (log.metric !== 'walk' || minutes == null || minutes <= 0) {
        throw new ORPCError('BAD_REQUEST', {
          message: MATCH_INVALID_SOURCE_CHALLENGE,
        });
      }

      return {
        count: minutes,
        durationSeconds: log.durationSeconds ?? minutes * 60,
        source: MATCH_ATTEMPT_SOURCE_BY_METRIC.walk,
      };
    }

    return null;
  }

  private standingParticipants(match: LoadedMatch) {
    return match.participants.map((row) => ({
      userId: row.userId,
      // Live first name on every board read — never a join-time snapshot.
      displayName: groupNameFor(row.user),
      image: row.user.image?.trim() ? row.user.image : null,
      isHost: row.userId === match.hostUserId,
      isPending: row.acceptedAt === null,
    }));
  }

  /**
   * Competitive social notice after a scoring attempt. Fail closed: a push
   * failure must not undo the write that just moved the board.
   */
  private async notifyBoardMove(
    match: LoadedMatch,
    board: MatchBoard,
    actorUserId: string,
    attemptId: string,
    actorScoreBefore: number,
  ): Promise<void> {
    const actorStanding = board.standings.find((row) => row.userId === actorUserId);
    if (!actorStanding) {
      return;
    }

    const acceptedIds = new Set(this.acceptedUserIds(match));
    const recipients = board.standings
      .filter((row) => acceptedIds.has(row.userId) && row.userId !== actorUserId)
      .map((row) => ({
        userId: row.userId,
        score: row.score,
        rank: row.rank,
      }));

    if (recipients.length === 0) {
      return;
    }

    try {
      await this.boardMoveNotifier.notifyParticipants({
        matchId: match.id,
        attemptOrEventId: attemptId,
        actorUserId,
        actorDisplayName: actorStanding.displayName,
        actorScoreBefore,
        actorScoreAfter: actorStanding.score,
        actorRank: actorStanding.rank,
        endsAt: board.endsAt,
        recipients,
      });
    } catch (error) {
      this.logger.error(`Could not notify board move for match ${match.id}`, error);
    }
  }

  private async viewerScore(match: LoadedMatch, userId: string): Promise<number> {
    const { standings } = computeStandings(
      this.standingParticipants(match),
      await this.loadScoringEvents(match),
      scoringRulesFor(match),
    );
    return standings.find((row) => row.userId === userId)?.score ?? 0;
  }

  private acceptedUserIds(match: LoadedMatch): string[] {
    return match.participants.filter((row) => row.acceptedAt !== null).map((row) => row.userId);
  }

  /**
   * Where a contest's score comes from. Attempt-driven modes read the sets
   * logged against the match plus the same activity logged anywhere else in
   * the app; `days_completed` reads the daily occurrences the member already
   * finished. No mode asks for a second log of work already done.
   */
  private async loadScoringEvents(match: LoadedMatch): Promise<StandingEvent[]> {
    if (match.scoringMode === 'days_completed') {
      return this.loadDailyCompletionEvents(match);
    }

    const timeZone = this.contestTimeZone(match);
    const attempts = match.attempts.map((attempt) => {
      const occurredAt = attemptOccurredAt(attempt);
      return {
        userId: attempt.userId,
        count: attempt.count,
        dayKey: dayKeyFor(timeZone, occurredAt),
        occurredAt,
      };
    });

    return [...attempts, ...(await this.loadTrackedWalkEvents(match, timeZone))];
  }

  /**
   * Walks the member already recorded elsewhere — the daily walk challenge,
   * or a workout imported from their health app. A contest must not make
   * somebody walk twice, so those minutes land on the board on their own.
   *
   * Hand-confirmed walks are excluded: a score anybody can type is not a
   * score the rest of the group can trust. Logs mirrored from a contest
   * MatchAttempt are also excluded — those minutes already score via the
   * attempt, and the mirror only exists so Mine goals can see the work.
   */
  private async loadTrackedWalkEvents(
    match: LoadedMatch,
    timeZone: string,
  ): Promise<StandingEvent[]> {
    if (match.metric !== 'walk') {
      return [];
    }

    const walks = await this.prisma.deviceActivityLog.findMany({
      where: {
        // Pending members are not read at all, rather than read and
        // discarded. Nobody's health data is touched before they accept.
        userId: { in: this.acceptedUserIds(match) },
        metric: 'walk',
        source: { in: TRACKED_WALK_SOURCES },
        AND: [withoutMatchAttemptActivityMirror()],
        // The walk itself has to fall inside the contest, so importing an old
        // workout mid-contest cannot backfill a win.
        OR: [
          { endedAt: { gte: match.startsAt, lte: match.endsAt } },
          {
            endedAt: null,
            createdAt: { gte: match.startsAt, lte: match.endsAt },
          },
        ],
      },
      select: {
        userId: true,
        durationSeconds: true,
        endedAt: true,
        createdAt: true,
      },
    });

    return walks.flatMap((walk) => {
      const minutes = Math.floor((walk.durationSeconds ?? 0) / 60);
      if (minutes < 1) {
        return [];
      }

      const occurredAt = walk.endedAt ?? walk.createdAt;
      return [
        {
          userId: walk.userId,
          count: minutes,
          dayKey: dayKeyFor(timeZone, occurredAt),
          occurredAt,
        },
      ];
    });
  }

  /**
   * A finished daily occurrence earns the day. Which occurrences count is the
   * host's call: the default takes any of them, so people managing different
   * things compete on showing up and nobody's conditions reach the board, and
   * `chosen_activity` narrows it to the contest's activity for a group racing
   * one habit. Either way the day comes from work already logged.
   */
  private async loadDailyCompletionEvents(match: LoadedMatch): Promise<StandingEvent[]> {
    const completions = await this.prisma.userChallenge.findMany({
      where: {
        // Pending members are not read at all, rather than read and discarded.
        // Nobody's health data is touched before they accept.
        userId: { in: this.acceptedUserIds(match) },
        frequency: 'daily',
        status: 'completed',
        completedAt: { gte: match.startsAt, lte: match.endsAt },
        ...this.dailyScopeFilter(match),
      },
      select: { userId: true, periodKey: true, completedAt: true },
    });

    return completions.flatMap((row) =>
      row.completedAt
        ? [
            {
              userId: row.userId,
              count: 1,
              dayKey: row.periodKey,
              occurredAt: row.completedAt,
            },
          ]
        : [],
    );
  }

  /**
   * Narrows a streak to its own activity. A challenge declares the activity
   * it measures, so the scope reads that rather than guessing from titles.
   */
  private dailyScopeFilter(
    match: LoadedMatch,
  ): { challenge: { deviceMetric: DeviceMetric } } | Record<string, never> {
    if (match.dailyScope !== 'chosen_activity') {
      return {};
    }

    return {
      challenge: { deviceMetric: DEVICE_METRIC_BY_MATCH_METRIC[match.metric] },
    };
  }

  /** One zone for the whole contest, so "done today" is the same day for everyone. */
  private contestTimeZone(match: LoadedMatch): string {
    return match.hostUser.profile?.timeZone ?? DEFAULT_TIME_ZONE;
  }

  /** The contest's current day, in the host's zone. */
  private todayKeyFor(match: LoadedMatch): string {
    return dayKeyFor(this.contestTimeZone(match), new Date());
  }

  private async scoreMatch(match: LoadedMatch): Promise<ScoredMatch> {
    const events = await this.loadScoringEvents(match);
    const accepted = new Set(this.acceptedUserIds(match));
    const dayStrip = dayStripFor({
      scoringMode: match.scoringMode,
      startsAt: match.startsAt,
      endsAt: match.endsAt,
      timeZone: this.contestTimeZone(match),
      now: new Date(),
    });
    const participants = this.standingParticipants(match);
    const rules = scoringRulesFor(match);
    const result = computeStandings(participants, events, rules);
    const honors =
      match.status === 'completed'
        ? computeMatchHonors({
            participants,
            events,
            attempts: this.honorAttemptsFor(match),
            rules,
            startsAt: match.startsAt,
            endsAt: match.endsAt,
            acceptedAtByUser: this.acceptedAtByUser(match),
          })
        : [];

    return {
      result,
      doneTodayUserIds: doneTodayUserIds(events, accepted, this.todayKeyFor(match)),
      dayStrip,
      movedDayKeysByUser: dayStrip ? movedDayKeysByUser(events, accepted, dayStrip) : new Map(),
      honors,
      events,
    };
  }

  /**
   * The live week for contests long enough to be played in weeks. Finished
   * contests have one ending, so nothing is read for them.
   */
  private async weeklyFor(
    match: LoadedMatch,
    viewerId: string,
    events: StandingEvent[],
  ): Promise<MatchWeekly | null> {
    const rules = scoringRulesFor(match);
    if (match.status !== 'open' || weekCountFor({ ...match, rules }) === null) {
      return null;
    }

    return weeklyRoundsFor({
      rules,
      startsAt: match.startsAt,
      endsAt: match.endsAt,
      timeZone: this.contestTimeZone(match),
      participants: this.standingParticipants(match),
      events,
      attempts: this.honorAttemptsFor(match),
      history: await this.loadTargetHistory(match, viewerId),
      acceptedAtByUser: this.acceptedAtByUser(match),
      viewerId,
      now: new Date(),
    });
  }

  /** Each week's top three, once the whole contest is over. */
  private weekPodiumsFor(match: LoadedMatch, events: StandingEvent[]): MatchWeekPodiums | null {
    const rules = scoringRulesFor(match);
    if (match.status !== 'completed' || weekCountFor({ ...match, rules }) === null) {
      return null;
    }

    return weekPodiumsFor({
      rules,
      startsAt: match.startsAt,
      endsAt: match.endsAt,
      timeZone: this.contestTimeZone(match),
      participants: this.standingParticipants(match),
      events,
    });
  }

  /**
   * The viewer's own activity in the weeks before the contest began, which is
   * what their first number is worked out from. Only measured work and only
   * this activity. Nobody else's history is read.
   */
  private async loadTargetHistory(
    match: LoadedMatch,
    viewerId: string,
  ): Promise<StandingEvent[]> {
    const since = new Date(match.startsAt.getTime() - (TARGET_HISTORY_DAYS + 1) * DAY_MS);
    const isWalk = match.metric === 'walk';
    const logs = await this.prisma.deviceActivityLog.findMany({
      where: {
        userId: viewerId,
        metric: DEVICE_METRIC_BY_MATCH_METRIC[match.metric],
        source: { in: isWalk ? TRACKED_WALK_SOURCES : ['in_app_pose'] },
        OR: [
          { endedAt: { gte: since, lt: match.startsAt } },
          { endedAt: null, createdAt: { gte: since, lt: match.startsAt } },
        ],
      },
      select: {
        userId: true,
        count: true,
        durationSeconds: true,
        endedAt: true,
        createdAt: true,
      },
    });
    const timeZone = this.contestTimeZone(match);

    return logs.flatMap((log) => {
      const count = isWalk ? Math.floor((log.durationSeconds ?? 0) / 60) : (log.count ?? 0);
      if (count < 1) {
        return [];
      }

      const occurredAt = log.endedAt ?? log.createdAt;
      return [{ userId: log.userId, count, dayKey: dayKeyFor(timeZone, occurredAt), occurredAt }];
    });
  }

  private acceptedAtByUser(match: LoadedMatch): Map<string, Date> {
    const byUser = new Map<string, Date>();
    for (const row of match.participants) {
      if (row.acceptedAt) {
        byUser.set(row.userId, row.acceptedAt);
      }
    }
    return byUser;
  }

  /** Attempt rows with duration, for fastest-set (and best-set) honors. */
  private honorAttemptsFor(match: LoadedMatch): HonorAttempt[] {
    const timeZone = this.contestTimeZone(match);
    return match.attempts.map((attempt) => {
      const occurredAt = attemptOccurredAt(attempt);
      return {
        userId: attempt.userId,
        count: attempt.count,
        durationSeconds: attempt.durationSeconds,
        dayKey: dayKeyFor(timeZone, occurredAt),
        occurredAt,
      };
    });
  }

  private async buildBoard(match: LoadedMatch, viewerId: string): Promise<MatchBoard> {
    const scored = await this.scoreMatch(match);
    const todayKey = this.todayKeyFor(match);
    const [reactions, cheersToYouToday, pinnedLevels, weekly] = await Promise.all([
      this.matchReactions.sentBy(match.id, viewerId, todayKey),
      this.matchReactions.receivedBy(match.id, viewerId, todayKey),
      this.pinnedBadgeLevels(match),
      this.weeklyFor(match, viewerId, scored.events),
    ]);
    return {
      ...this.boardFrom(match, viewerId, scored, reactions, cheersToYouToday, pinnedLevels),
      weekly,
      weekPodiums: this.weekPodiumsFor(match, scored.events),
    };
  }

  private async pinnedBadgeLevels(match: LoadedMatch): Promise<Map<string, number>> {
    const pins = match.participants.flatMap((participant) => {
      const badgeId = participant.user.profile?.pinnedBadgeId;
      return badgeId ? [{ userId: participant.userId, badgeId }] : [];
    });

    if (pins.length === 0) {
      return new Map();
    }

    const awards = await this.prisma.badgeAward.findMany({
      where: {
        OR: pins.map((pin) => ({ userId: pin.userId, badgeId: pin.badgeId })),
      },
      select: { userId: true, badgeId: true, level: true },
    });

    return new Map(awards.map((award) => [award.userId, award.level]));
  }

  private boardFrom(
    match: LoadedMatch,
    viewerId: string,
    scored: ScoredMatch,
    reactionsByRecipient: ReadonlyMap<string, MatchReactionSent[]>,
    cheersToYouToday: MatchReactionReceived[] = [],
    pinnedLevels: ReadonlyMap<string, number> = new Map(),
  ): MatchBoard {
    const { result, doneTodayUserIds: doneToday, dayStrip } = scored;
    const { standings } = result;
    const yourScore = standings.find((row) => row.userId === viewerId)?.score ?? 0;

    const opponentNames = standings
      .filter((row) => row.userId !== viewerId)
      .map((row) => row.displayName);

    return {
      id: match.id,
      token: match.inviteToken,
      inviteUrl: this.inviteUrlFor(match.inviteToken),
      title: this.contestTitleFor(match, opponentNames),
      hostTitle: match.title?.trim() || null,
      metric: match.metric,
      scoringMode: match.scoringMode,
      dailyScope: match.dailyScope,
      startsAt: match.startsAt.toISOString(),
      endsAt: match.endsAt.toISOString(),
      status: match.status,
      participantCount: match.participants.length,
      participantCap: MATCH_PARTICIPANT_CAP,
      yourScore,
      yourBestCount: yourScore,
      winnerUserId: match.winnerUserId,
      standings: standings.map((row) => ({
        ...row,
        isYou: row.userId === viewerId,
        doneToday: doneToday.has(row.userId),
        yourReactionsToday: reactionsByRecipient.get(row.userId) ?? [],
        pinnedBadgeId: pinnedBadgeIdFor(match, row.userId),
        pinnedBadgeLevel: pinnedBadgeLevelFor(match, row.userId, pinnedLevels),
        ...(dayStrip ? { movedDayKeys: scored.movedDayKeysByUser.get(row.userId) ?? [] } : {}),
      })),
      canSaveCrew: this.canSaveCrew(match),
      dayStrip,
      ...(match.status === 'completed' ? { honors: scored.honors } : {}),
      ...(cheersToYouToday && cheersToYouToday.length > 0 ? { cheersToYouToday } : {}),
    };
  }

  /**
   * A crew is offered from a contest that already happened and had other
   * people in it. Contests seated from a crew are skipped — that roster is
   * saved already.
   */
  private canSaveCrew(match: LoadedMatch): boolean {
    return match.status !== 'open' && match.crewId === null && match.participants.length > 1;
  }

  private async awardMatchAttempt(
    userId: string,
    matchId: string,
    attempt: { id: string },
    metric: MatchMetric,
    input: {
      count: number;
      durationSeconds: number;
      source: string;
      proofClipId?: string;
      performedAt?: Date;
      isCreditedCopy?: boolean;
    },
  ): Promise<void> {
    const occurredAt = input.performedAt ?? new Date();
    if (input.source === 'in_app_pose' && input.isCreditedCopy !== true) {
      await this.badges?.evaluateQuiet(userId, {
        kind: 'camera_set',
        sourceKind: 'match_attempt',
        sourceId: attempt.id,
        metric,
        source: 'in_app_pose',
        count: input.count,
        durationSeconds: input.durationSeconds,
        distanceMeters: 0,
        occurredAt,
        proofClipId: input.proofClipId ?? null,
      });
    }

    await this.badges?.evaluateQuiet(userId, {
      kind: 'match_attempt',
      sourceId: attempt.id,
      matchId,
      occurredAt,
      proofClipId: input.proofClipId ?? null,
    });
  }
}
