import { Inject, Injectable, Logger, Optional, forwardRef } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import {
  activityMeetsTarget,
  displayChallengeTitle,
  fieldProgress,
  isDeviceCapture,
  isPoseMetric,
  isWorkoutMetric,
  practiceActivityReason,
  resolveEnrollmentTargetCount,
  resolveEnrollmentTargetDuration,
  toChallengeCapture,
  toChallengeIcon,
  type DeviceActivity,
  type DeviceMetric,
  type NotificationPayload,
} from '@product/contract';
import {
  Prisma,
  type Challenge,
  type ChallengeCompletionKind,
  type ChallengeFrequency,
  type HealthCategory,
  type PrismaClient,
  type SurpriseEvidenceRequest,
  type UserChallenge,
  type UserChallengeStatus,
} from '@product/db';
import { ACTIVITY_PROOF_CLIP_ARGS } from '../../../shared/constants/activity-proof-clip.js';
import { VISIBLE_OCCURRENCE_FILTER } from '../../../shared/constants/visible-occurrence.js';
import { type AuthenticatedUser, requireUser } from '../../../shared/types/authenticated-user.js';
import { activityProofClipFrom } from '../../../shared/utils/activity-proof-clip.js';
import { DEFAULT_TIME_ZONE } from '../../../shared/utils/day-key.js';
import { periodKeyFor } from '../../../shared/utils/period-key.js';
import {
  canAccessChallenge,
  challengeAccessFilter,
} from '../../../shared/membership/entitlements.js';
import { resolveMembershipActive } from '../../../shared/membership/resolve-membership-active.js';
import { ENVIRONMENT } from '../../shared-modules/config/config.tokens.js';
import type { Environment } from '../../shared-modules/config/environment.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import {
  createAcceptEvidenceValidator,
  EVIDENCE_VALIDATOR,
  type EvidenceValidator,
} from '../../shared-modules/evidence/index.js';
import { EngagementDeliveryService } from '../../shared-modules/engagement/index.js';
import {
  OBJECT_STORAGE,
  type ObjectStorage,
} from '../../shared-modules/storage/index.js';
import {
  MATCHES_SERVICE,
  type PoseContestCreditor,
} from '../matches/matches.tokens.js';
import { BadgeAwardService, streakFact } from '../badges/index.js';
import { PointsAwardService } from '../points/index.js';
import { StreakService, type StreakAdvance } from '../streak/index.js';
import type {
  ActivityItemDto,
  CompleteChallengeDto,
  ListActivityDto,
  ListChallengeHistoryDto,
  ListTodayChallengesDto,
  StartChallengeDto,
  SurpriseEvidenceRequestDto,
  TodayChallengeDto,
} from './dto/index.js';
import {
  GYM_PHOTO_CONTENT_TYPE,
  GYM_PHOTO_SIGNED_URL_TTL_SECONDS,
} from './constants/gym-photo.js';
import { requireEvidenceFor, type ChallengeEvidenceInput } from './evidence.js';
import {
  computeGymPhotoExpiry,
  gymPhotoObjectKey,
} from './gym-photo-expiry.js';
import {
  clampedPenalty,
  requireSurprisePhoto,
  shouldRequestSurpriseEvidence,
  surprisePhotoExpectation,
} from './surprise-evidence.js';
import { SURPRISE_EVIDENCE_ROLL } from './surprise-evidence.tokens.js';
import { parseStoredDraft, requireMatchingDraft } from './draft.js';
import { requireDeviceActivityFor } from './device-activity.js';
import { CHALLENGE_HISTORY_LIMIT, historyEvidence, historyLog, historyOutcome } from './history.js';
import { requireLogFor, requireSleepLogFor, type ChallengeLogPayload } from './logs.js';
import { requireVitalsFor, type ChallengeVitalsInput } from './vitals.js';

/** Rows returned by the activity feed, per source, before the merge is trimmed. */
const ACTIVITY_PAGE_SIZE = 50;

/** A person's own goal on the enrolment behind an occurrence. */
type EnrollmentGoal = { targetCount: number | null; targetDurationMinutes: number | null };

type AssignmentRecord = UserChallenge & {
  challenge: Challenge;
  surpriseEvidenceRequest: SurpriseEvidenceRequest | null;
  enrollment: EnrollmentGoal | null;
  deviceActivityLog: { externalId: string | null } | null;
};

const ASSIGNMENT_INCLUDE = {
  challenge: true,
  surpriseEvidenceRequest: true,
  enrollment: { select: { targetCount: true, targetDurationMinutes: true } },
  deviceActivityLog: { select: { externalId: true } },
} as const;

function challengeDisplayTitle(assignment: {
  challenge: {
    title: string;
    deviceMetric?: string | null;
    targetCount?: number | null;
  };
  enrollment?: EnrollmentGoal | null;
}): string {
  return displayChallengeTitle({
    title: assignment.challenge.title,
    metric: assignment.challenge.deviceMetric,
    count: resolveEnrollmentTargetCount(
      assignment.challenge.targetCount,
      assignment.enrollment?.targetCount,
    ),
  });
}

function captureForAssignment(assignment: {
  challenge: {
    captureKind?: string;
    deviceMetric?: string | null;
    targetDurationMinutes?: number | null;
    targetDistanceMeters?: number | null;
    targetCount?: number | null;
    completionKind?: string;
  };
  enrollment?: EnrollmentGoal | null;
}) {
  return toChallengeCapture({
    ...assignment.challenge,
    targetCount: resolveEnrollmentTargetCount(
      assignment.challenge.targetCount,
      assignment.enrollment?.targetCount,
    ),
    targetDurationMinutes: resolveEnrollmentTargetDuration(
      assignment.challenge.targetDurationMinutes,
      assignment.enrollment?.targetDurationMinutes,
    ),
  });
}

/** Walk and camera-counted exercises keep their name; everything else stays out of the friend flow. */
function successPayloadMetric(
  deviceMetric: string | null | undefined,
): NonNullable<NotificationPayload['metric']> {
  if (deviceMetric === 'walk') {
    return deviceMetric;
  }

  return deviceMetric && isPoseMetric(deviceMetric) ? deviceMetric : 'other';
}

/**
 * Inbox + Expo push payload that reopens `/challenge/success`. Every value is
 * a string so the same object fits Expo push `data`.
 */
function completionSuccessPayload(input: {
  userChallengeId: string;
  title: string;
  pointsAwarded: number;
  currentStreakDays: number;
  count: number | null;
  targetCount: number | null;
  deviceMetric: string | null | undefined;
}): NotificationPayload {
  const metric = successPayloadMetric(input.deviceMetric);

  const payload: NotificationPayload = {
    userChallengeId: input.userChallengeId,
    title: input.title,
    points: String(input.pointsAwarded),
    streak: String(input.currentStreakDays),
    metric,
  };

  if (input.count != null && input.count >= 0) {
    payload.count = String(input.count);
  }

  if (input.targetCount != null && input.targetCount > 0) {
    payload.target = String(input.targetCount);
  }

  return payload;
}

/** Expo only accepts string values in notification `data`. */
function pushDataFromPayload(payload: NotificationPayload): Record<string, string> {
  const data: Record<string, string> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (typeof value === 'string' && value.length > 0) {
      data[key] = value;
    }
  }
  return data;
}

/** The period key currently open for each cadence, in the user's own zone. */
type DueWindow = Record<ChallengeFrequency, string>;

@Injectable()
export class ChallengesService {
  private readonly logger = new Logger(ChallengesService.name);
  private readonly surpriseRoll: () => number;

  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaClient,
    private readonly streak: StreakService,
    @Inject(forwardRef(() => MATCHES_SERVICE))
    private readonly matches: PoseContestCreditor,
    @Inject(EVIDENCE_VALIDATOR)
    private readonly evidenceValidator: EvidenceValidator = createAcceptEvidenceValidator(),
    @Optional()
    @Inject(SURPRISE_EVIDENCE_ROLL)
    surpriseRoll?: () => number,
    @Optional()
    private readonly delivery?: EngagementDeliveryService,
    @Optional()
    @Inject(OBJECT_STORAGE)
    private readonly storage?: ObjectStorage,
    @Optional()
    @Inject(ENVIRONMENT)
    private readonly environment?: Environment,
    @Optional()
    private readonly badges?: BadgeAwardService,
    @Optional()
    private readonly points?: PointsAwardService,
  ) {
    this.surpriseRoll = surpriseRoll ?? Math.random;
  }

  /**
   * A measured set logged elsewhere (contest board, extra practice) finishes
   * every open Mine occurrence that tracks the same activity and whose goal
   * that set already meets. Short sets stay out: they only bank progress via
   * the activity log the caller wrote. Failures stay quiet so the original
   * save is never undone. Returns the occurrence ids that completed.
   */
  async creditMeasuredActivity(
    currentUser: AuthenticatedUser | null | undefined,
    activity: DeviceActivity,
  ): Promise<string[]> {
    const user = requireUser(currentUser);
    const { timeZone, membershipActive } = await this.profileAccessFor(user.id);
    const window = this.dueWindow(timeZone);

    await Promise.all([
      this.settleExpiredEvidence(user.id),
      this.materialiseDueOccurrences(user.id, window, membershipActive),
    ]);

    const assignments = await this.prisma.userChallenge.findMany({
      where: {
        ...this.dueFilter(user.id, window),
        status: { in: ['pending', 'in_progress'] },
        challenge: {
          ...challengeAccessFilter(membershipActive),
          deviceMetric: activity.metric,
        },
        AND: [VISIBLE_OCCURRENCE_FILTER],
      },
      include: ASSIGNMENT_INCLUDE,
    });

    const credited: string[] = [];
    for (const assignment of assignments) {
      const capture = captureForAssignment(assignment);
      if (!isDeviceCapture(capture.kind) || !activityMeetsTarget(activity, capture.target)) {
        continue;
      }

      try {
        // Contests are credited by the caller (practice or contest submit), so
        // finishing Mine here must not create a second MatchAttempt.
        await this.complete(user, assignment.id, undefined, undefined, undefined, activity, {
          creditContests: false,
          awardWorkPoints: false,
        });
        credited.push(assignment.id);
      } catch (error) {
        this.logger.warn(
          `Could not credit measured activity to challenge ${assignment.id}`,
          error instanceof Error ? error.message : error,
        );
      }
    }

    return credited;
  }

  /**
   * Everything due right now: today's daily challenges plus any weekly or
   * monthly ones whose period is still open. Occurrences are materialised on
   * read, so a user who does not open the app simply has none created.
   */
  async listToday(
    currentUser: AuthenticatedUser | null | undefined,
    knownAccess?: { timeZone: string; membershipActive: boolean },
  ): Promise<ListTodayChallengesDto> {
    const user = requireUser(currentUser);
    const { timeZone, membershipActive } =
      knownAccess ?? (await this.profileAccessFor(user.id));
    const window = this.dueWindow(timeZone);

    await Promise.all([
      this.settleExpiredEvidence(user.id),
      this.materialiseDueOccurrences(user.id, window, membershipActive),
    ]);

    const assignments = await this.prisma.userChallenge.findMany({
      where: {
        ...this.dueFilter(user.id, window),
        challenge: challengeAccessFilter(membershipActive),
        AND: [VISIBLE_OCCURRENCE_FILTER],
      },
      include: ASSIGNMENT_INCLUDE,
      orderBy: [
        { challenge: { sortOrder: 'asc' } },
        { frequency: 'asc' },
        { challenge: { title: 'asc' } },
      ],
    });

    const challenges = assignments.map((assignment) => this.toTodayChallenge(assignment));

    return {
      dayKey: window.daily,
      challenges,
      completedCount: challenges.filter((item) => item.status === 'completed').length,
      totalCount: challenges.length,
    };
  }

  /**
   * Moves a pending occurrence to `in_progress`. Points are only awarded on
   * completion, so this is purely a state transition and is safe to retry.
   */
  async start(
    currentUser: AuthenticatedUser | null | undefined,
    userChallengeId: string,
  ): Promise<StartChallengeDto> {
    const user = requireUser(currentUser);
    const assignment = await this.findOwnedAssignment(user.id, userChallengeId);

    // Scoping the update to `pending` stops a concurrent completion from being
    // rolled back to `in_progress`.
    await this.prisma.userChallenge.updateMany({
      where: { id: assignment.id, status: 'pending' },
      data: { status: 'in_progress', startedAt: new Date() },
    });

    const started = await this.prisma.userChallenge.findUniqueOrThrow({
      where: { id: assignment.id },
      include: ASSIGNMENT_INCLUDE,
    });

    return { challenge: this.toTodayChallenge(started) };
  }

  async complete(
    currentUser: AuthenticatedUser | null | undefined,
    userChallengeId: string,
    vitals?: ChallengeVitalsInput,
    evidence?: ChallengeEvidenceInput,
    logFields?: {
      glucose?: Parameters<typeof requireLogFor>[1]['glucose'];
      peakFlow?: Parameters<typeof requireLogFor>[1]['peakFlow'];
      water?: Parameters<typeof requireLogFor>[1]['water'];
      carbs?: Parameters<typeof requireLogFor>[1]['carbs'];
      sleep?: Parameters<typeof requireSleepLogFor>[1];
    },
    deviceActivity?: DeviceActivity,
    options: { creditContests?: boolean; awardWorkPoints?: boolean } = {},
  ): Promise<CompleteChallengeDto> {
    const creditContests = options.creditContests !== false;
    const awardWorkPoints = options.awardWorkPoints ?? creditContests;
    const user = requireUser(currentUser);
    await this.settleExpiredEvidence(user.id);
    const assignment = await this.findOwnedAssignment(user.id, userChallengeId);

    if (assignment.status === 'completed') {
      let extraPointsAwarded = 0;
      if (deviceActivity) {
        extraPointsAwarded = await this.saveExtraPoseSetAfterCompletion(
          user,
          assignment,
          deviceActivity,
          { creditContests, awardWorkPoints },
        );
      }
      return this.completionSnapshot(user.id, assignment, {
        pointsAwarded: extraPointsAwarded,
        penaltyApplied: 0,
      });
    }

    if (assignment.status === 'awaiting_evidence') {
      return this.finishSurprisePhoto(user, assignment, evidence);
    }

    const reading = requireVitalsFor(assignment.challenge.completionKind, vitals);
    const photo = requireEvidenceFor(assignment.challenge.completionKind, evidence);
    const capture = captureForAssignment(assignment);
    const log =
      requireLogFor(assignment.challenge.completionKind, logFields ?? {}) ??
      requireSleepLogFor(capture, logFields?.sleep);
    const activity = requireDeviceActivityFor(capture, deviceActivity);

    if (photo) {
      const verdict = await this.evidenceValidator.validateGymPhoto(photo);
      if (!verdict.accepted) {
        throw new ORPCError('BAD_REQUEST', { message: verdict.reason });
      }
    }

    if (
      shouldRequestSurpriseEvidence({
        completionKind: assignment.challenge.completionKind,
        captureKind: capture.kind,
        chancePercent: assignment.challenge.surpriseEvidenceChancePercent,
        unitSample: this.surpriseRoll(),
      })
    ) {
      return this.openSurpriseRequest(user, assignment, reading);
    }

    const gymPhoto = photo
      ? await this.storeGymSharePhoto(user.id, assignment.id, photo)
      : null;

    return this.rewardCompletion(user, assignment, reading, log, activity, {
      creditContests,
      awardWorkPoints,
      gymPhoto,
    });
  }

  /**
   * Owner-only signed URL for a gym finish selfie that is still within retention.
   * Never throws for a missing or foreign id — returns null so History stays card-only.
   */
  async getGymSharePhoto(
    currentUser: AuthenticatedUser | null | undefined,
    userChallengeId: string,
  ): Promise<{ photoUrl: string | null }> {
    const user = requireUser(currentUser);
    const row = await this.prisma.userChallenge.findFirst({
      where: { id: userChallengeId, userId: user.id },
      select: { photoKey: true, photoExpiresAt: true },
    });

    if (!row?.photoKey || !row.photoExpiresAt || row.photoExpiresAt.getTime() <= Date.now()) {
      return { photoUrl: null };
    }

    if (!this.storage || this.environment?.storage.mode === 'disabled') {
      return { photoUrl: null };
    }

    try {
      const photoUrl = await this.storage.presignGet(
        row.photoKey,
        GYM_PHOTO_SIGNED_URL_TTL_SECONDS,
      );
      return { photoUrl };
    } catch (error) {
      this.logger.warn(`Failed to sign gym photo for ${userChallengeId}`, error);
      return { photoUrl: null };
    }
  }

  /**
   * Writes partial form fields. Starts the occurrence if it was still pending
   * so a finish nudge has a clock. Never awards points.
   */
  async saveDraft(
    currentUser: AuthenticatedUser | null | undefined,
    userChallengeId: string,
    draft: Parameters<typeof requireMatchingDraft>[1],
  ): Promise<StartChallengeDto> {
    const user = requireUser(currentUser);
    const assignment = await this.findOwnedAssignment(user.id, userChallengeId);

    if (assignment.status === 'completed') {
      throw new ORPCError('BAD_REQUEST', {
        message: 'This challenge is already finished',
      });
    }

    requireMatchingDraft(assignment.challenge.completionKind, draft);

    const updated = await this.prisma.userChallenge.update({
      where: { id: assignment.id },
      data: {
        draft,
        draftUpdatedAt: new Date(),
        status: assignment.status === 'pending' ? 'in_progress' : assignment.status,
        startedAt: assignment.startedAt ?? new Date(),
      },
      include: ASSIGNMENT_INCLUDE,
    });

    return { challenge: this.toTodayChallenge(updated) };
  }

  async skipEvidence(
    currentUser: AuthenticatedUser | null | undefined,
    userChallengeId: string,
  ): Promise<CompleteChallengeDto> {
    const user = requireUser(currentUser);
    await this.settleExpiredEvidence(user.id);
    const assignment = await this.findOwnedAssignment(user.id, userChallengeId);

    if (assignment.status === 'completed') {
      return this.completionSnapshot(user.id, assignment, {
        pointsAwarded: 0,
        penaltyApplied: 0,
      });
    }

    if (assignment.status !== 'awaiting_evidence') {
      throw new ORPCError('BAD_REQUEST', {
        message: 'This challenge is not waiting for a photo',
      });
    }

    return this.penalizeEvidence(assignment, 'skipped');
  }

  private async finishSurprisePhoto(
    user: AuthenticatedUser,
    assignment: AssignmentRecord,
    evidence: ChallengeEvidenceInput | undefined,
  ): Promise<CompleteChallengeDto> {
    const request = assignment.surpriseEvidenceRequest;
    if (!request || request.status !== 'pending') {
      return this.penalizeEvidence(assignment, 'expired');
    }

    if (request.expiresAt.getTime() <= Date.now()) {
      return this.penalizeEvidence(assignment, 'expired');
    }

    const photo = requireSurprisePhoto(evidence);
    const verdict = await this.evidenceValidator.validatePhoto(
      photo,
      surprisePhotoExpectation({
        completionKind: assignment.challenge.completionKind,
        title: challengeDisplayTitle(assignment),
        instruction: assignment.challenge.instruction,
      }),
    );

    if (!verdict.accepted) {
      throw new ORPCError('BAD_REQUEST', { message: verdict.reason });
    }

    await this.prisma.surpriseEvidenceRequest.update({
      where: { id: request.id },
      data: { status: 'submitted' },
    });

    return this.rewardCompletion(user, assignment, null);
  }

  private async openSurpriseRequest(
    user: AuthenticatedUser,
    assignment: AssignmentRecord,
    reading: ChallengeVitalsInput | null,
  ): Promise<CompleteChallengeDto> {
    const windowSeconds = assignment.challenge.surpriseEvidenceWindowSeconds;
    const penaltyPoints = assignment.challenge.surpriseEvidencePenaltyPoints;
    const expiresAt = new Date(Date.now() + windowSeconds * 1000);
    const idempotencyKey = `challenge_evidence_request:${assignment.id}`;

    const opened = await this.prisma.$transaction(async (tx) => {
      if (reading) {
        await tx.vitalReading.upsert({
          where: { userChallengeId: assignment.id },
          create: {
            userChallengeId: assignment.id,
            systolic: reading.systolic,
            diastolic: reading.diastolic,
            pulse: reading.pulse,
            notes: reading.notes,
          },
          update: {
            systolic: reading.systolic,
            diastolic: reading.diastolic,
            pulse: reading.pulse,
            notes: reading.notes,
            recordedAt: new Date(),
          },
        });
      }

      const request = await tx.surpriseEvidenceRequest.upsert({
        where: { userChallengeId: assignment.id },
        create: {
          userChallengeId: assignment.id,
          windowSeconds,
          penaltyPoints,
          expiresAt,
        },
        update: {},
      });

      const updated = await tx.userChallenge.update({
        where: { id: assignment.id },
        data: {
          status: 'awaiting_evidence',
          startedAt: assignment.startedAt ?? new Date(),
        },
        include: ASSIGNMENT_INCLUDE,
      });

      await tx.notification.upsert({
        where: { idempotencyKey },
        create: {
          userId: user.id,
          kind: 'evidence',
          title: 'Photo check',
          body: `Send a photo for ${challengeDisplayTitle(assignment)} in the next ${windowSeconds} seconds.`,
          idempotencyKey,
        },
        update: {},
      });

      return { updated, request };
    });

    return this.completionSnapshot(user.id, opened.updated, {
      pointsAwarded: 0,
      penaltyApplied: 0,
      evidenceRequest: this.toEvidenceRequestDto(opened.request, 'awaiting_evidence'),
    });
  }

  private async rewardCompletion(
    user: AuthenticatedUser,
    assignment: AssignmentRecord,
    reading: ChallengeVitalsInput | null,
    log: ChallengeLogPayload | null = null,
    activity: DeviceActivity | null = null,
    options: {
      creditContests?: boolean;
      awardWorkPoints?: boolean;
      gymPhoto?: { photoKey: string; photoExpiresAt: Date } | null;
    } = {},
  ): Promise<CompleteChallengeDto> {
    const creditContests = options.creditContests !== false;
    const awardWorkPoints = options.awardWorkPoints !== false;
    const gymPhoto = options.gymPhoto ?? null;
    const idempotencyKey = `challenge_complete:${assignment.id}`;
    const paysCatalogPoints = !isWorkoutMetric(assignment.challenge.deviceMetric ?? '');
    const rewardPoints = paysCatalogPoints ? assignment.challenge.rewardPoints : 0;
    const displayTitle = challengeDisplayTitle(assignment);
    const pushTitle = 'Challenge completed';
    const pushBody = `You earned ${rewardPoints} points for ${displayTitle}.`;

    const result = await this.prisma.$transaction(async (tx) => {
      const existingLedger = await tx.pointLedgerEntry.findUnique({
        where: { idempotencyKey },
      });

      if (existingLedger) {
        if (gymPhoto) {
          await tx.userChallenge.update({
            where: { id: assignment.id },
            data: {
              photoKey: gymPhoto.photoKey,
              photoExpiresAt: gymPhoto.photoExpiresAt,
            },
          });
        }
        const profile = await tx.userProfile.findUniqueOrThrow({
          where: { userId: user.id },
        });
        const refreshed = await tx.userChallenge.findUniqueOrThrow({
          where: { id: assignment.id },
          include: ASSIGNMENT_INCLUDE,
        });
        return {
          fresh: false as const,
          dto: this.toCompleteDto(refreshed, profile, 0, 0),
        };
      }

      const completed = await tx.userChallenge.update({
        where: { id: assignment.id },
        data: {
          status: 'completed',
          completionOutcome: 'rewarded',
          startedAt: assignment.startedAt ?? new Date(),
          completedAt: new Date(),
          draft: Prisma.DbNull,
          draftUpdatedAt: null,
          ...(gymPhoto
            ? { photoKey: gymPhoto.photoKey, photoExpiresAt: gymPhoto.photoExpiresAt }
            : {}),
        },
        include: ASSIGNMENT_INCLUDE,
      });

      if (log) {
        await tx.challengeLog.upsert({
          where: { userChallengeId: assignment.id },
          create: {
            userChallengeId: assignment.id,
            payload: log,
          },
          update: {
            payload: log,
            recordedAt: new Date(),
          },
        });
      }

      if (activity) {
        await this.persistDeviceActivity(tx, user.id, assignment.id, activity);
      }

      if (reading) {
        await tx.vitalReading.upsert({
          where: { userChallengeId: assignment.id },
          create: {
            userChallengeId: assignment.id,
            systolic: reading.systolic,
            diastolic: reading.diastolic,
            pulse: reading.pulse,
            notes: reading.notes,
          },
          update: {
            systolic: reading.systolic,
            diastolic: reading.diastolic,
            pulse: reading.pulse,
            notes: reading.notes,
            recordedAt: new Date(),
          },
        });
      }

      if (paysCatalogPoints) {
        await tx.pointLedgerEntry.create({
          data: {
            userId: user.id,
            delta: rewardPoints,
            reason: `Completed: ${displayTitle}`,
            idempotencyKey,
            userChallengeId: assignment.id,
          },
        });
      }

      const activeAt = activity?.endedAt ? new Date(activity.endedAt) : new Date();
      const streak = await this.streak.recordActiveDay(
        user.id,
        tx,
        Number.isNaN(activeAt.getTime()) ? new Date() : activeAt,
      );

      const profile = paysCatalogPoints
        ? await tx.userProfile.update({
            where: { userId: user.id },
            data: { pointsBalance: { increment: rewardPoints } },
          })
        : await tx.userProfile.findUniqueOrThrow({
            where: { userId: user.id },
          });

      const targetCount = resolveEnrollmentTargetCount(
        assignment.challenge.targetCount,
        assignment.enrollment?.targetCount,
      );
      const payload = completionSuccessPayload({
        userChallengeId: assignment.id,
        title: displayTitle,
        pointsAwarded: rewardPoints,
        currentStreakDays: streak.currentStreakDays,
        count: activity?.count ?? null,
        targetCount,
        deviceMetric: assignment.challenge.deviceMetric,
      });

      await tx.notification.upsert({
        where: { idempotencyKey },
        create: {
          userId: user.id,
          kind: 'success',
          title: pushTitle,
          body: pushBody,
          payload,
          idempotencyKey,
        },
        update: {},
      });

      return {
        fresh: true as const,
        dto: this.toCompleteDto(completed, profile, rewardPoints, 0),
        payload,
        streak,
      };
    });

    let dto = result.dto;
    let awardedPushBody = pushBody;

    if (result.fresh && !paysCatalogPoints && awardWorkPoints && activity) {
      const award = await this.awardWorkoutPoints(user.id, assignment.id, activity, result.streak);
      dto = {
        ...dto,
        pointsAwarded: award.pointsAwarded,
        pointsBalance: award.pointsBalance,
      };
      awardedPushBody = `You earned ${award.pointsAwarded} points for ${displayTitle}.`;
      if (result.payload) {
        result.payload.points = String(award.pointsAwarded);
      }
      await this.prisma.notification.updateMany({
        where: { userId: user.id, idempotencyKey },
        data: { body: awardedPushBody, payload: result.payload },
      });
    }

    if (result.fresh) {
      // Inbox is already written; push and social fan-out must not block complete.
      void this.sendCompletionPush(user.id, pushTitle, awardedPushBody, result.payload).catch(
        (error: unknown) => {
          this.logger.error('Completion push failed after a successful complete', error);
        },
      );
      void this.streak.announceMilestone(user.id, result.streak);
      await this.awardAfterChallenge(user.id, assignment.id, activity, result.streak);
    } else {
      if (activity) {
        await this.awardCameraSet(user.id, assignment.id, activity, 'challenge_set');
      }
      await this.badges?.evaluateDeckDayIfCleared(user.id, new Date());
    }

    // Fresh and retry both re-run contest credit when this path owns it.
    // creditPosePractice is idempotent on the set's externalId per match.
    if (creditContests) {
      await this.creditOpenPoseContests(user, activity);
    }

    return dto;
  }

  private activitySessionId(assignmentId: string, activity: DeviceActivity | null): string {
    return activity?.externalId ?? `challenge:${assignmentId}`;
  }

  private async awardWorkoutPoints(
    userId: string,
    assignmentId: string | null,
    activity: DeviceActivity,
    streak: StreakAdvance | null,
  ): Promise<{ pointsAwarded: number; pointsBalance: number }> {
    if (!this.points) {
      const profile = await this.ensureProfile(userId);
      return { pointsAwarded: 0, pointsBalance: profile.pointsBalance };
    }

    return this.points.awardMeasuredWork({
      userId,
      sessionId: this.activitySessionId(assignmentId ?? 'session', activity),
      metric: activity.metric,
      source: activity.source,
      count: activity.count,
      durationSeconds: activity.durationSeconds,
      userChallengeId: assignmentId,
      streak,
    });
  }

  /**
   * A set that arrives after today's Mine goal is already done still banks as
   * practice progress and lands on open contests. A retry of the finishing set
   * (same externalId) only re-runs contest credit.
   */
  private async saveExtraPoseSetAfterCompletion(
    user: AuthenticatedUser,
    assignment: AssignmentRecord,
    activity: DeviceActivity,
    options: { creditContests: boolean; awardWorkPoints: boolean },
  ): Promise<number> {
    if (
      activity.source !== 'in_app_pose' ||
      !isPoseMetric(activity.metric) ||
      (activity.count ?? 0) <= 0
    ) {
      return 0;
    }

    const finishingExternalId = assignment.deviceActivityLog?.externalId ?? null;
    const isFinishingSetRetry =
      Boolean(activity.externalId) && activity.externalId === finishingExternalId;

    if (!isFinishingSetRetry && activity.externalId) {
      await this.persistExtraPracticeActivity(user.id, activity);
    }

    if (options.creditContests) {
      await this.creditOpenPoseContests(user, activity);
    }

    await this.awardCameraSet(user.id, activity.externalId ?? assignment.id, activity, 'practice_set');

    if (!options.awardWorkPoints) {
      return 0;
    }

    const award = await this.awardWorkoutPoints(user.id, null, activity, null);
    return award.pointsAwarded;
  }

  /** Banks a post-completion set as a practice row (no occurrence attached). */
  private async persistExtraPracticeActivity(
    userId: string,
    activity: DeviceActivity,
  ): Promise<void> {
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

  /**
   * A camera-counted habit set also belongs on every open contest that scores
   * that exercise. Quiet on failure so a board error never undoes the finish.
   */
  private async creditOpenPoseContests(
    user: AuthenticatedUser,
    activity: DeviceActivity | null,
  ): Promise<void> {
    if (!activity) {
      return;
    }

    if (
      activity.source !== 'in_app_pose' ||
      !isPoseMetric(activity.metric) ||
      (activity.count ?? 0) <= 0
    ) {
      return;
    }

    const clientAttemptId =
      activity.externalId ??
      `pose-credit:${user.id}:${activity.metric}:${activity.count ?? 0}:${activity.durationSeconds ?? 0}:${activity.startedAt ?? activity.endedAt ?? ''}`;

    try {
      await this.matches.creditPosePractice(user, {
        metric: activity.metric,
        count: activity.count ?? 0,
        durationSeconds: activity.durationSeconds ?? 0,
        source: 'in_app_pose',
        clientAttemptId,
      });
    } catch (error) {
      this.logger.warn(
        'Could not credit pose completion to open contests',
        error instanceof Error ? error.message : error,
      );
    }
  }

  /**
   * Best-effort push for a fresh completion. A send failure must not fail the
   * completion itself; retries that hit an existing ledger never call this.
   */
  private async sendCompletionPush(
    userId: string,
    title: string,
    body: string,
    payload: NotificationPayload,
  ): Promise<void> {
    if (!this.delivery) {
      return;
    }

    try {
      await this.delivery.send({
        source: 'completion',
        audience: 'all_devices',
        pushes: [
          {
            userId,
            title,
            body,
            data: pushDataFromPayload(payload),
          },
        ],
      });
    } catch (error) {
      this.logger.warn(
        `Completion push failed for user ${userId}: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
    }
  }

  private async penalizeEvidence(
    assignment: AssignmentRecord,
    resolution: 'skipped' | 'expired',
  ): Promise<CompleteChallengeDto> {
    const request = assignment.surpriseEvidenceRequest;
    const penaltyPoints =
      request?.penaltyPoints ?? assignment.challenge.surpriseEvidencePenaltyPoints;
    const idempotencyKey = `challenge_evidence_penalty:${assignment.id}`;

    return this.prisma.$transaction(async (tx) => {
      const existingLedger = await tx.pointLedgerEntry.findUnique({
        where: { idempotencyKey },
      });

      if (existingLedger) {
        const profile = await tx.userProfile.findUniqueOrThrow({
          where: { userId: assignment.userId },
        });
        const refreshed = await tx.userChallenge.findUniqueOrThrow({
          where: { id: assignment.id },
          include: ASSIGNMENT_INCLUDE,
        });
        return this.toCompleteDto(refreshed, profile, 0, Math.abs(existingLedger.delta));
      }

      if (request) {
        await tx.surpriseEvidenceRequest.update({
          where: { id: request.id },
          data: { status: resolution },
        });
      }

      const completed = await tx.userChallenge.update({
        where: { id: assignment.id },
        data: {
          status: 'completed',
          completionOutcome: 'penalized',
          startedAt: assignment.startedAt ?? new Date(),
          completedAt: new Date(),
        },
        include: ASSIGNMENT_INCLUDE,
      });

      const profileBefore = await tx.userProfile.upsert({
        where: { userId: assignment.userId },
        create: { userId: assignment.userId },
        update: {},
      });
      const applied = clampedPenalty(profileBefore.pointsBalance, penaltyPoints);

      await tx.pointLedgerEntry.create({
        data: {
          userId: assignment.userId,
          delta: -applied,
          reason:
            resolution === 'expired'
              ? `Missed photo: ${challengeDisplayTitle(assignment)}`
              : `Skipped photo: ${challengeDisplayTitle(assignment)}`,
          idempotencyKey,
          userChallengeId: assignment.id,
        },
      });

      await tx.notification.upsert({
        where: { idempotencyKey },
        create: {
          userId: assignment.userId,
          kind: 'penalty',
          title: 'Photo check missed',
          body:
            applied > 0
              ? `${applied} points deducted for ${challengeDisplayTitle(assignment)}.`
              : `The photo window closed for ${challengeDisplayTitle(assignment)}.`,
          idempotencyKey,
        },
        update: {},
      });

      const profile = await tx.userProfile.update({
        where: { userId: assignment.userId },
        data: { pointsBalance: { decrement: applied } },
      });

      return this.toCompleteDto(completed, profile, 0, applied);
    });
  }

  private async settleExpiredEvidence(userId: string): Promise<void> {
    const overdue = await this.prisma.userChallenge.findMany({
      where: {
        userId,
        status: 'awaiting_evidence',
        surpriseEvidenceRequest: {
          status: 'pending',
          expiresAt: { lte: new Date() },
        },
      },
      include: ASSIGNMENT_INCLUDE,
    });

    for (const assignment of overdue) {
      if (assignment.status !== 'awaiting_evidence') {
        continue;
      }

      await this.penalizeEvidence(assignment, 'expired');
    }
  }

  private async completionSnapshot(
    userId: string,
    assignment: AssignmentRecord,
    extras: {
      pointsAwarded: number;
      penaltyApplied: number;
      evidenceRequest?: SurpriseEvidenceRequestDto | null;
    },
  ): Promise<CompleteChallengeDto> {
    const profile = await this.ensureProfile(userId);
    const challenge = this.toTodayChallenge(assignment);
    return {
      challenge,
      pointsBalance: profile.pointsBalance,
      currentStreakDays: profile.currentStreakDays,
      pointsAwarded: extras.pointsAwarded,
      evidenceRequest: extras.evidenceRequest ?? challenge.evidenceRequest,
      penaltyApplied: extras.penaltyApplied,
    };
  }

  private toCompleteDto(
    assignment: AssignmentRecord,
    profile: { pointsBalance: number; currentStreakDays: number },
    pointsAwarded: number,
    penaltyApplied: number,
  ): CompleteChallengeDto {
    const challenge = this.toTodayChallenge(assignment);
    return {
      challenge,
      pointsBalance: profile.pointsBalance,
      currentStreakDays: profile.currentStreakDays,
      pointsAwarded,
      evidenceRequest: challenge.evidenceRequest,
      penaltyApplied,
    };
  }

  /**
   * The activity feed is the points ledger merged with practice sessions, which
   * are recorded but unrewarded. Both sources are read at the page size, then
   * trimmed together so the newest rows win regardless of which source they
   * came from.
   */
  async listActivity(currentUser: AuthenticatedUser | null | undefined): Promise<ListActivityDto> {
    const user = requireUser(currentUser);

    const [entries, practice] = await Promise.all([
      this.prisma.pointLedgerEntry.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: ACTIVITY_PAGE_SIZE,
      }),
      this.prisma.deviceActivityLog.findMany({
        where: {
          userId: user.id,
          userChallengeId: null,
          NOT: {
            externalId: {
              startsWith: 'match-attempt:',
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: ACTIVITY_PAGE_SIZE,
      }),
    ]);

    const items: ActivityItemDto[] = [
      ...entries.map((entry) => ({
        id: entry.id,
        delta: entry.delta,
        reason: entry.reason,
        createdAt: entry.createdAt.toISOString(),
        kind: 'points' as const,
        count: null,
      })),
      ...practice.map((session) => ({
        id: session.id,
        delta: 0,
        reason: practiceActivityReason(session.metric as DeviceMetric),
        createdAt: session.createdAt.toISOString(),
        kind: 'practice' as const,
        count: session.metric === 'pushups' ? (session.count ?? 0) : null,
      })),
    ];

    items.sort((left, right) => right.createdAt.localeCompare(left.createdAt));

    return { items: items.slice(0, ACTIVITY_PAGE_SIZE) };
  }

  async listHistory(
    currentUser: AuthenticatedUser | null | undefined,
    challengeId: string,
  ): Promise<ListChallengeHistoryDto> {
    const user = requireUser(currentUser);

    const assignments = await this.prisma.userChallenge.findMany({
      where: {
        userId: user.id,
        challengeId,
        status: 'completed',
      },
      orderBy: [{ completedAt: 'desc' }, { periodKey: 'desc' }],
      take: CHALLENGE_HISTORY_LIMIT,
      include: {
        challenge: { select: { completionKind: true } },
        vitalReading: true,
        challengeLog: true,
        deviceActivityLog: true,
        surpriseEvidenceRequest: true,
        ledgerEntries: { select: { delta: true } },
        proofClips: ACTIVITY_PROOF_CLIP_ARGS,
      },
    });

    return {
      challengeId,
      entries: assignments.map((assignment) => ({
        id: assignment.id,
        periodKey: assignment.periodKey,
        completedAt: (assignment.completedAt ?? assignment.updatedAt).toISOString(),
        outcome: historyOutcome(assignment.completionOutcome),
        pointsDelta: assignment.ledgerEntries.reduce((total, entry) => total + entry.delta, 0),
        log: historyLog({
          completionKind: assignment.challenge.completionKind,
          vitalReading: assignment.vitalReading,
          challengeLogPayload: assignment.challengeLog?.payload,
          deviceActivity: assignment.deviceActivityLog,
        }),
        evidence: historyEvidence(assignment.surpriseEvidenceRequest?.status),
        proofClip: activityProofClipFrom(assignment.proofClips),
      })),
    };
  }

  /**
   * Only daily challenges carry the streak. A monthly check-up completed once
   * should not imply a month of consecutive daily effort.
   */
  /** Creates the occurrence rows for any enrolment whose period has opened. */
  private async materialiseDueOccurrences(
    userId: string,
    window: DueWindow,
    membershipActive: boolean,
  ): Promise<void> {
    const enrollments = await this.prisma.challengeEnrollment.findMany({
      where: {
        userId,
        isActive: true,
        challenge: challengeAccessFilter(membershipActive),
      },
      select: { id: true, challengeId: true, frequency: true },
    });

    if (enrollments.length === 0) {
      return;
    }

    await this.prisma.userChallenge.createMany({
      data: enrollments.map((enrollment) => ({
        userId,
        challengeId: enrollment.challengeId,
        enrollmentId: enrollment.id,
        frequency: enrollment.frequency,
        periodKey: window[enrollment.frequency],
      })),
      // The unique key on (user, challenge, period) makes this the whole
      // idempotency story — re-reading the list never duplicates or resets.
      skipDuplicates: true,
    });
  }

  private dueWindow(timeZone: string): DueWindow {
    return {
      daily: periodKeyFor('daily', timeZone),
      weekly: periodKeyFor('weekly', timeZone),
      monthly: periodKeyFor('monthly', timeZone),
    };
  }

  private dueFilter(userId: string, window: DueWindow) {
    return {
      userId,
      OR: [
        { frequency: 'daily' as const, periodKey: window.daily },
        { frequency: 'weekly' as const, periodKey: window.weekly },
        { frequency: 'monthly' as const, periodKey: window.monthly },
      ],
    };
  }

  /** One profile read for the fields Today needs on every list. */
  private async profileAccessFor(userId: string): Promise<{
    timeZone: string;
    membershipActive: boolean;
  }> {
    const [profile, membershipActive] = await Promise.all([
      this.prisma.userProfile.findUnique({
        where: { userId },
        select: { timeZone: true },
      }),
      resolveMembershipActive(this.prisma, userId),
    ]);

    return {
      timeZone: profile?.timeZone ?? DEFAULT_TIME_ZONE,
      membershipActive,
    };
  }

  private async findOwnedAssignment(userId: string, userChallengeId: string) {
    const assignment = await this.prisma.userChallenge.findUnique({
      where: { id: userChallengeId },
      include: ASSIGNMENT_INCLUDE,
    });

    if (!assignment || assignment.userId !== userId) {
      throw new ORPCError('NOT_FOUND', {
        message: 'Challenge assignment not found',
      });
    }

    await this.assertChallengeAccess(userId, assignment.challenge);

    return assignment;
  }

  /**
   * Every occurrence mutation — start, draft, complete, skip — passes through
   * `findOwnedAssignment`, so a lapsed membership cannot keep playing a paid
   * challenge that was already on the board when it lapsed.
   */
  private async assertChallengeAccess(
    userId: string,
    challenge: { requiresMembership: boolean },
  ): Promise<void> {
    if (!challenge.requiresMembership) {
      return;
    }

    const membershipActive = await this.membershipActiveFor(userId);

    if (canAccessChallenge({ requiresMembership: true, membershipActive })) {
      return;
    }

    throw new ORPCError('FORBIDDEN', {
      message: 'Membership is required for this challenge',
      data: { reason: 'membership_required' },
    });
  }

  private async membershipActiveFor(userId: string): Promise<boolean> {
    return resolveMembershipActive(this.prisma, userId);
  }

  /**
   * Persists a validated gym selfie for History share. Storage failure is
   * logged and the finish still rewards without a photoKey.
   */
  private async storeGymSharePhoto(
    userId: string,
    userChallengeId: string,
    photo: ChallengeEvidenceInput,
  ): Promise<{ photoKey: string; photoExpiresAt: Date } | null> {
    if (!this.storage || this.environment?.storage.mode === 'disabled') {
      return null;
    }

    const photoKey = gymPhotoObjectKey(userId, userChallengeId);
    const membershipActive = await this.membershipActiveFor(userId);
    const photoExpiresAt = computeGymPhotoExpiry({
      completedAt: new Date(),
      membershipActive,
    });

    try {
      await this.storage.put({
        key: photoKey,
        body: Buffer.from(photo.imageBase64, 'base64'),
        contentType: photo.mimeType === 'image/png' ? 'image/png' : GYM_PHOTO_CONTENT_TYPE,
      });
      return { photoKey, photoExpiresAt };
    } catch (error) {
      this.logger.warn(`Failed to store gym photo for ${userChallengeId}`, error);
      return null;
    }
  }

  private async ensureProfile(userId: string) {
    return this.prisma.userProfile.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }

  /**
   * A partial save of this same session (a walk paused short, then walked on)
   * already holds its externalId with no occurrence attached. Completing
   * replaces that row in the same transaction, so the walk is one session.
   */
  private async persistDeviceActivity(
    tx: Prisma.TransactionClient,
    userId: string,
    userChallengeId: string,
    activity: DeviceActivity,
  ): Promise<void> {
    const existing = activity.externalId
      ? await tx.deviceActivityLog.findUnique({
          where: { userId_externalId: { userId, externalId: activity.externalId } },
          select: { id: true, userChallengeId: true },
        })
      : null;

    if (existing?.userChallengeId && existing.userChallengeId !== userChallengeId) {
      throw new ORPCError('BAD_REQUEST', {
        message: 'That workout was already used for another challenge',
      });
    }

    if (existing && existing.userChallengeId === null) {
      await tx.deviceActivityLog.delete({ where: { id: existing.id } });
    }

    const fields = {
      source: activity.source,
      metric: activity.metric,
      durationSeconds: activity.durationSeconds ?? null,
      distanceMeters: activity.distanceMeters ?? null,
      count: activity.count ?? null,
      startedAt: activity.startedAt ? new Date(activity.startedAt) : null,
      endedAt: activity.endedAt ? new Date(activity.endedAt) : null,
      externalId: activity.externalId ?? null,
    };

    await tx.deviceActivityLog.upsert({
      where: { userChallengeId },
      create: {
        userId,
        userChallengeId,
        ...fields,
      },
      update: fields,
    });
  }

  private toTodayChallenge(assignment: {
    id: string;
    challengeId: string;
    periodKey: string;
    frequency: ChallengeFrequency;
    status: UserChallengeStatus;
    draft?: unknown;
    surpriseEvidenceRequest?: SurpriseEvidenceRequest | null;
    enrollment?: EnrollmentGoal | null;
    challenge: {
      title: string;
      description: string;
      category: HealthCategory;
      rewardPoints: number;
      sortOrder: number;
      completionKind: ChallengeCompletionKind;
      instruction: string;
      icon: string;
      captureKind?: string;
      deviceMetric?: string | null;
      targetDurationMinutes?: number | null;
      targetDistanceMeters?: number | null;
      targetCount?: number | null;
    };
  }): TodayChallengeDto {
    const draft = parseStoredDraft(assignment.draft);
    const capture = captureForAssignment(assignment);
    return {
      id: assignment.id,
      challengeId: assignment.challengeId,
      title: challengeDisplayTitle(assignment),
      description: assignment.challenge.description,
      category: assignment.challenge.category,
      rewardPoints: assignment.challenge.rewardPoints,
      sortOrder: assignment.challenge.sortOrder,
      status: assignment.status,
      frequency: assignment.frequency,
      completionKind: assignment.challenge.completionKind,
      instruction: assignment.challenge.instruction || assignment.challenge.description,
      icon: toChallengeIcon(assignment.challenge.icon),
      periodKey: assignment.periodKey,
      evidenceRequest: this.toEvidenceRequestDto(
        assignment.surpriseEvidenceRequest,
        assignment.status,
      ),
      draft,
      progress: fieldProgress({
        completionKind: assignment.challenge.completionKind,
        status: assignment.status,
        draft,
      }),
      capture,
    };
  }

  private toEvidenceRequestDto(
    request: SurpriseEvidenceRequest | null | undefined,
    status: UserChallengeStatus,
  ): SurpriseEvidenceRequestDto | null {
    if (status !== 'awaiting_evidence' || !request || request.status !== 'pending') {
      return null;
    }

    if (request.expiresAt.getTime() <= Date.now()) {
      return null;
    }

    return {
      expiresAt: request.expiresAt.toISOString(),
      windowSeconds: request.windowSeconds,
      penaltyPoints: request.penaltyPoints,
    };
  }

  private async awardAfterChallenge(
    userId: string,
    userChallengeId: string,
    activity: DeviceActivity | null,
    streak: StreakAdvance,
  ): Promise<void> {
    if (activity) {
      await this.awardCameraSet(userId, userChallengeId, activity, 'challenge_set');
    }

    const occurredAt = activity?.endedAt ? new Date(activity.endedAt) : new Date();
    if (streak.advanced) {
      await this.badges?.evaluateQuiet(
        userId,
        streakFact(userId, streak, Number.isNaN(occurredAt.getTime()) ? new Date() : occurredAt),
      );
    }

    await this.badges?.evaluateDeckDayIfCleared(
      userId,
      Number.isNaN(occurredAt.getTime()) ? new Date() : occurredAt,
    );
  }

  private async awardCameraSet(
    userId: string,
    sourceId: string,
    activity: DeviceActivity,
    sourceKind: 'practice_set' | 'challenge_set',
  ): Promise<void> {
    if (activity.source !== 'in_app_pose' && activity.source !== 'in_app_gps') {
      return;
    }

    const occurredAt = activity.endedAt ? new Date(activity.endedAt) : new Date();
    await this.badges?.evaluateQuiet(userId, {
      kind: 'camera_set',
      sourceKind,
      sourceId,
      metric: activity.metric,
      source: activity.source,
      count: activity.count ?? 0,
      durationSeconds: activity.durationSeconds ?? 0,
      distanceMeters: activity.distanceMeters ?? 0,
      occurredAt: Number.isNaN(occurredAt.getTime()) ? new Date() : occurredAt,
      proofClipId: null,
    });
  }
}
