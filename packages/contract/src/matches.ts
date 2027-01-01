import { oc } from '@orpc/contract';
import { z } from 'zod';
import {
  isLengthAllowedForScoringMode,
  isScoringModeAllowedForMetric,
  MATCH_PARTICIPANT_CAP,
  MATCH_TITLE_MAX,
  matchAttemptSourceSchema,
  matchDailyScopeSchema,
  matchDayStripSchema,
  matchDurationDaysSchema,
  matchInviteTokenSchema,
  matchMetricSchema,
  matchReactionKindSchema,
  matchReactionReceivedSchema,
  matchScoringModeSchema,
  matchStandingSchema,
  matchStatusSchema,
  matchWeekStandingSchema,
  matchWindowSchema,
  resolveMatchLength,
} from './match-board.js';
import { activityProofClipSchema } from './proof-clips.js';

// The pure half lives in ./match-board so clients can import the link and
// label helpers without pulling the oRPC contract runtime in with them.
export {
  MATCH_ATTEMPT_MAX_BY_METRIC,
  MATCH_ATTEMPT_SOURCE_BY_METRIC,
  MATCH_DAY_STRIP_MAX_DAYS,
  MATCH_LENGTH_MAX_DAYS,
  MATCH_LENGTH_MIN_DAYS,
  MATCH_METRIC_MEASURE,
  MATCH_MIN_DAYS_BY_SCORING_MODE,
  MATCH_MODES_BY_METRIC,
  MATCH_PARTICIPANT_CAP,
  MATCH_TITLE_MAX,
  MATCH_PRESET_DAYS,
  MATCH_WEEKLY_MIN_DAYS,
  MATCH_WINDOWS_BY_SCORING_MODE,
  POSE_METRICS,
  REPORT_STATS_METRICS,
  formatMatchMetricScore,
  isLengthAllowedForScoringMode,
  isPoseMetric,
  isScoringModeAllowedForMetric,
  isWindowAllowedForScoringMode,
  matchAttemptSourceSchema,
  matchContestTitle,
  matchDailyScopeSchema,
  matchDayKeySchema,
  matchDayStripSchema,
  matchDurationDaysSchema,
  matchGroupPhrase,
  matchInviteTokenSchema,
  matchInviteUrl,
  matchLengthDays,
  matchMetricSchema,
  matchNudgePush,
  matchReactionKindSchema,
  matchReactionReceivedSchema,
  matchReactionSentSchema,
  matchScoreUnit,
  matchScoringModeSchema,
  matchStandingSchema,
  matchStatusSchema,
  matchTimeLeft,
  matchWeekStandingSchema,
  matchWindowLength,
  matchWindowSchema,
  resolveMatchLength,
} from './match-board.js';
export type {
  MatchAttemptSource,
  MatchDailyScope,
  MatchDayStrip,
  MatchLength,
  MatchPushCopy,
  MatchReactionKind,
  MatchReactionReceived,
  MatchReactionSent,
  MatchWeekStanding,
} from './match-board.js';

export const createMatchInputSchema = z
  .object({
    /**
     * One of the shortcut lengths. Alternative to `durationDays` rather than a
     * companion to it: a contest has one length, so sending both is rejected
     * instead of silently resolved one way.
     */
    window: matchWindowSchema.optional(),
    /** A length the shortcuts do not cover, in whole days from the start. */
    durationDays: matchDurationDaysSchema.optional(),
    /** Older clients predate walks and always meant push-ups. */
    metric: matchMetricSchema.default('pushups'),
    /** Older clients predate scoring modes and always meant `best_single`. */
    scoringMode: matchScoringModeSchema.default('best_single'),
    /**
     * Only read under `days_completed`. The default is what every streak
     * counted before a host could narrow one.
     */
    dailyScope: matchDailyScopeSchema.default('any_challenge'),
    /**
     * Seats a saved roster instead of waiting on a link. Absent means the
     * host shares a link, which stays the default path.
     */
    crewId: z.string().min(1).optional(),
    /**
     * Seats specific people the host already competed with (or share a crew
     * with). Combined with `crewId` seats, capped by MATCH_PARTICIPANT_CAP
     * including the host. Strangers are rejected server-side.
     */
    participantUserIds: z
      .array(z.string().min(1))
      .max(MATCH_PARTICIPANT_CAP - 1)
      .optional(),
    /**
     * Optional host label for the contest. When omitted, the board derives a
     * title from participant names.
     */
    title: z.string().trim().min(1).max(MATCH_TITLE_MAX).optional(),
    /**
     * Habit occurrence that motivated this contest (distribution flywheel).
     * When set, the server may seed the host's first attempt from that
     * completion's verified count.
     */
    sourceUserChallengeId: z.string().min(1).optional(),
    /** Prior contest in a challenge chain (A → B → C). */
    parentMatchId: z.string().min(1).optional(),
    experimentId: z.string().min(1).optional(),
    experimentVariantKey: z.string().min(1).max(64).optional(),
    /**
     * Optional host score to bank immediately (e.g. reps just performed).
     * Preferred over deriving from `sourceUserChallengeId` when both are set.
     */
    seedCount: z.number().int().positive().max(200_000).optional(),
  })
  .superRefine((input, ctx) => {
    if (input.window !== undefined && input.durationDays !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Pick a preset length or a number of days, not both',
        path: ['durationDays'],
      });
      return;
    }

    if (input.window === undefined && input.durationDays === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A contest needs a length',
        path: ['window'],
      });
      return;
    }

    if (!isScoringModeAllowedForMetric(input.metric, input.scoringMode)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'That scoring mode is not available for this activity',
        path: ['scoringMode'],
      });
      return;
    }

    const length = resolveMatchLength(input);
    if (isLengthAllowedForScoringMode(input.scoringMode, length)) {
      return;
    }

    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'That length is not available for this scoring mode',
      path: input.durationDays === undefined ? ['window'] : ['durationDays'],
    });
  });

/**
 * Side awards on a finished group, beyond the official winner. Computed lazily
 * on read with standings; optional so older clients ignore the field.
 */
export const matchHonorKindSchema = z.enum([
  'champion',
  'best_set',
  'fastest_set',
  'biggest_day',
  'comeback',
  'photo_finish',
  'first_score',
  'iron_week',
]);

export const matchHonorSchema = z.object({
  kind: matchHonorKindSchema,
  userId: z.string().min(1),
  displayName: z.string().min(1),
  /** Brag title for the poster, e.g. "Comeback King!". */
  title: z.string().min(1),
  /** Supporting proof line under the title, e.g. "4th → 2nd". */
  proof: z.string().min(1),
  /** First-person share-sheet line when this slide is active. */
  shareText: z.string().min(1),
  /** Fill token key for the honor poster palette. */
  palette: z.string().min(1),
});

/**
 * The week inside a longer total contest. Everyone restarts level each week and
 * is ranked on that week's count; the contest itself still goes to the highest
 * total, which stays in `standings`.
 */
export const matchWeeklySchema = z.object({
  /** The week being played, counted from 1. */
  week: z.number().int().positive(),
  weekCount: z.number().int().min(2),
  /** When this week closes, at midnight in the contest's zone. */
  endsAt: z.string().datetime(),
  /**
   * A personal goal for today, in the metric's own unit. It earns nothing and
   * ranks nobody. Null until they have an active day to work it out from. Only
   * ever the viewer's own: nobody sees another member's number.
   */
  yourTarget: z.number().int().positive().nullable(),
  /** What the viewer has done today, in the metric's own unit. */
  yourToday: z.number().int().nonnegative(),
  standings: z.array(matchWeekStandingSchema),
  /** The week that just closed. Null in week one, or when nobody scored. */
  lastWeek: z
    .object({
      week: z.number().int().positive(),
      standings: z.array(matchWeekStandingSchema),
      honors: z.array(matchHonorSchema),
    })
    .nullable(),
});

/** Who stood on each week's podium, for the end of a contest played in weeks. */
export const matchWeekPodiumsSchema = z.object({
  weekCount: z.number().int().positive(),
  places: z.array(matchWeekStandingSchema.extend({ week: z.number().int().positive() })),
});

export const matchBoardSchema = z.object({
  id: z.string().min(1),
  token: z.string().min(1),
  /**
   * The shareable `https` invite. Built server-side so no client has to know
   * which origin this deployment serves links from.
   */
  inviteUrl: z.string().url(),
  /**
   * Host label when set; otherwise a name derived from other participants.
   * Optional for older API builds that omitted it.
   */
  title: z.string().min(1).optional(),
  /**
   * The name the host typed when creating the contest, or null when they left
   * it blank. Distinct from `title`, which falls back to participant names.
   * Optional for older API builds.
   */
  hostTitle: z.string().min(1).nullable().optional(),
  metric: matchMetricSchema,
  scoringMode: matchScoringModeSchema,
  /** Which finished days count. Only meaningful under `days_completed`. */
  dailyScope: matchDailyScopeSchema,
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  status: matchStatusSchema,
  participantCount: z.number().int().nonnegative(),
  participantCap: z.number().int().positive(),
  /** The caller's score under `scoringMode`. Unit comes from `matchScoreUnit`. */
  yourScore: z.number().int().nonnegative(),
  /** @deprecated Mirrors `yourScore`. See `matchStandingSchema.bestCount`. */
  yourBestCount: z.number().int().nonnegative(),
  winnerUserId: z.string().min(1).nullable(),
  standings: z.array(matchStandingSchema),
  /**
   * Whether to offer "Save this crew" to the viewer. Derived server-side: the
   * host of a finished contest that had other people in it and was not itself
   * seated from a crew.
   */
  canSaveCrew: z.boolean(),
  /**
   * A streak contest of a week or less draws its days as squares. Null for
   * every other contest. Optional for older API builds.
   */
  dayStrip: matchDayStripSchema.nullable().optional(),
  /**
   * Weekly rounds inside a live total contest of two weeks or more. Null for
   * every other contest. Optional for older API builds.
   */
  weekly: matchWeeklySchema.nullable().optional(),
  /**
   * Each week's top three, once a contest played in weeks has finished. Null
   * for every other contest. Optional for older API builds.
   */
  weekPodiums: matchWeekPodiumsSchema.nullable().optional(),
  /**
   * Finished-group honors for the share carousel. Present when the contest is
   * completed; omitted or empty for live/cancelled boards and older APIs.
   */
  honors: z.array(matchHonorSchema).optional(),
  /**
   * Cheers and nudges other members sent the viewer today, in send order.
   * Optional so older API builds stay compatible.
   */
  cheersToYouToday: z.array(matchReactionReceivedSchema).optional(),
  /**
   * Work and consistency points this submit awarded. Present on a set save,
   * absent when the board is only read.
   */
  pointsAwarded: z.number().int().nonnegative().optional(),
});

export const matchInviteLinkSchema = z.object({
  token: z.string().min(1),
  url: z.string().min(1),
});

export const createMatchOutputSchema = z.object({
  match: matchBoardSchema,
  /** @deprecated Mirrors `match.token` and `match.inviteUrl`. */
  invite: matchInviteLinkSchema,
});

export const matchTokenInputSchema = z.object({
  token: matchInviteTokenSchema,
});

/**
 * Optional purpose for the public invite preview. Link-preview bots must not
 * stamp firstOpenedAt or fire challenge_link_opened.
 */
export const publicMatchInvitePurposeSchema = z.enum(['open', 'link_preview']).default('open');

export const publicMatchInviteInputSchema = z.object({
  token: matchInviteTokenSchema,
  purpose: publicMatchInvitePurposeSchema.optional(),
});

export const matchPreviewSchema = z.object({
  token: z.string().min(1),
  matchId: z.string().min(1),
  hostDisplayName: z.string().min(1),
  /**
   * The host's profile photo, so the invite shows who is asking. Optional for
   * older API builds.
   */
  hostImage: z.string().min(1).nullable().optional(),
  metric: matchMetricSchema,
  scoringMode: matchScoringModeSchema,
  dailyScope: matchDailyScopeSchema,
  endsAt: z.string().datetime(),
  participantCount: z.number().int().nonnegative(),
  participantCap: z.number().int().positive(),
  status: matchStatusSchema,
  alreadyJoined: z.boolean(),
  viewerIsHost: z.boolean(),
  /** Host's best attempt so far — the score to beat when present. */
  hostScore: z.number().int().nonnegative().nullable(),
  parentMatchId: z.string().min(1).nullable(),
  experimentId: z.string().min(1).nullable(),
  experimentVariantKey: z.string().min(1).nullable(),
});

/**
 * Public, rate-safe invite card for the marketing site / deferred install.
 * Intentionally omits private health data and match id enumeration aids beyond
 * the unguessable token.
 */
export const publicMatchInvitePreviewSchema = z.object({
  token: z.string().min(1),
  hostDisplayName: z.string().min(1),
  /**
   * Profile photo URL or data URL, shown on the link preview to anyone holding
   * the link. Null when the host has none.
   */
  hostImage: z.string().min(1).nullable(),
  /**
   * The host-written contest name. Null when the host left it blank: the
   * derived title names the other participants, which the public card never
   * shows.
   */
  title: z.string().min(1).nullable(),
  metric: matchMetricSchema,
  scoringMode: matchScoringModeSchema,
  hostScore: z.number().int().nonnegative().nullable(),
  status: matchStatusSchema,
  endsAt: z.string().datetime(),
});

export const matchIdInputSchema = z.object({
  matchId: z.string().min(1),
});

/**
 * Another member's score going up, as the board already shows it: who and
 * when, never what they did to get there or anything from outside the group.
 */
export const matchMoveSchema = z.object({
  displayName: z.string().min(1),
  image: z.string().min(1).nullable(),
  movedAt: z.string().datetime(),
});

export const matchListItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  /**
   * The name the host typed when creating the contest, or null when they left
   * it blank. Distinct from `title`, which falls back to participant names.
   * Optional for older API builds.
   */
  hostTitle: z.string().min(1).nullable().optional(),
  metric: matchMetricSchema,
  scoringMode: matchScoringModeSchema,
  dailyScope: matchDailyScopeSchema,
  endsAt: z.string().datetime(),
  status: matchStatusSchema,
  participantCount: z.number().int().nonnegative(),
  /** The caller's score under `scoringMode`. Unit comes from `matchScoreUnit`. */
  yourScore: z.number().int().nonnegative(),
  /** @deprecated Mirrors `yourScore`. See `matchStandingSchema.bestCount`. */
  yourBestCount: z.number().int().nonnegative(),
  yourRank: z.number().int().positive().nullable(),
  /**
   * The top of the standings in rank order, at most three rows and always
   * including the caller, so a card can show the race without the board.
   */
  roster: z.array(matchStandingSchema),
  /**
   * Weekly rounds inside a live total contest of two weeks or more. Null for
   * every other contest. Optional for older API builds.
   */
  weekly: matchWeeklySchema.nullable().optional(),
  /**
   * The latest move by another accepted member during the contest's current
   * day, or null when nobody else has scored today.
   */
  lastMove: matchMoveSchema.nullable(),
  /**
   * Everyone in the group in rank order, for the faces on the Groups list
   * that light up once a member has done today. Optional for older API builds.
   */
  standings: z.array(matchStandingSchema).optional(),
  /**
   * The viewer's primary brag title from honors, for past-group rows.
   * Null when they earned none. Optional for older API builds.
   */
  yourHonorTitle: z.string().min(1).nullable().optional(),
});

export const listMyMatchesOutputSchema = z.object({
  live: z.array(matchListItemSchema),
  ended: z.array(matchListItemSchema),
});

/** Live groups only. Finished groups are not loaded or scored. */
export const listLiveMatchesOutputSchema = z.object({
  live: z.array(matchListItemSchema),
});

/**
 * Counts for the folded Past groups row. `wonCount` is groups whose declared
 * winner is the caller, so a shared first place counts for one person.
 */
export const pastGroupsSummaryOutputSchema = z.object({
  endedCount: z.number().int().nonnegative(),
  wonCount: z.number().int().nonnegative(),
});

export const submitMatchAttemptInputSchema = z.object({
  matchId: z.string().min(1),
  /** Reps for a push-up contest, minutes walked for a walk one. */
  count: z.number().int().positive().max(200_000),
  durationSeconds: z.number().int().nonnegative().max(86_400),
  /**
   * How the attempt was captured. The server checks it against the contest's
   * metric rather than taking the client's word for what was logged.
   */
  source: matchAttemptSourceSchema,
  /**
   * Stable id for this set on the device. Retries with the same id must not
   * create a second MatchAttempt (flaky network must not double the board).
   * Optional for older clients; the server mints one when it is missing.
   */
  clientAttemptId: z.string().min(1).max(128).optional(),
  /**
   * When the set finished on the phone. Used for the contest day and streak
   * when a set syncs later. Optional for older clients.
   */
  performedAt: z.string().datetime().optional(),
  /**
   * Clip that filmed this set. Linked to the MatchAttempt (and its mirror
   * activity log) so History and member activity can open it.
   */
  proofClipId: z.string().min(1).optional(),
});

export const createMatchContract = oc
  .route({ method: 'POST', path: '/matches' })
  .input(createMatchInputSchema)
  .output(createMatchOutputSchema);

export const listMyMatchesContract = oc
  .route({ method: 'GET', path: '/matches' })
  .output(listMyMatchesOutputSchema);

export const listLiveMatchesContract = oc
  .route({ method: 'GET', path: '/matches/live' })
  .output(listLiveMatchesOutputSchema);

export const getPastGroupsSummaryContract = oc
  .route({ method: 'GET', path: '/matches/past/summary' })
  .output(pastGroupsSummaryOutputSchema);

export const previewMatchContract = oc
  .route({ method: 'GET', path: '/matches/invite' })
  .input(matchTokenInputSchema)
  .output(matchPreviewSchema);

export const publicPreviewMatchContract = oc
  .route({ method: 'GET', path: '/matches/invite/public' })
  .input(publicMatchInviteInputSchema)
  .output(publicMatchInvitePreviewSchema);

export const joinMatchContract = oc
  .route({ method: 'POST', path: '/matches/join' })
  .input(matchTokenInputSchema)
  .output(matchBoardSchema);

export const getMatchContract = oc
  .route({ method: 'GET', path: '/matches/detail' })
  .input(matchIdInputSchema)
  .output(matchBoardSchema);

export const submitMatchAttemptContract = oc
  .route({ method: 'POST', path: '/matches/attempts' })
  .input(submitMatchAttemptInputSchema)
  .output(matchBoardSchema);

export const cancelMatchContract = oc
  .route({ method: 'POST', path: '/matches/cancel' })
  .input(matchIdInputSchema)
  .output(matchBoardSchema);

/**
 * One tap on a member's face. The server decides whether that tap is a cheer
 * or a nudge is allowed — done today or not — rather than trusting the client.
 */
export const reactToMatchMemberInputSchema = z.object({
  matchId: z.string().min(1),
  toUserId: z.string().min(1),
  kind: matchReactionKindSchema,
});

/** Idempotent per pair and day: a repeat returns the same board and sends nothing. */
export const reactToMatchMemberContract = oc
  .route({ method: 'POST', path: '/matches/react' })
  .input(reactToMatchMemberInputSchema)
  .output(matchBoardSchema);

/** A member who is not the host steps out of a live group. The host cancels instead. */
export const leaveMatchContract = oc
  .route({ method: 'POST', path: '/matches/leave' })
  .input(matchIdInputSchema)
  .output(listMyMatchesOutputSchema);

/**
 * One member's sets in this contest. A play target appears only when they
 * posted a proof clip to the group board — not a feed, just their attempts.
 */
export const listMatchMemberActivityInputSchema = z.object({
  matchId: z.string().min(1),
  userId: z.string().min(1),
});

export const matchMemberAttemptSchema = z.object({
  attemptId: z.string().min(1),
  count: z.number().int().nonnegative(),
  performedAt: z.string().datetime(),
  /** Present only when a clip was posted to this group for that set. */
  proofClipId: z.string().min(1).nullable(),
  /** Same shape History uses so the detail screen can open the clip. */
  proofClip: activityProofClipSchema.nullable(),
});

export const listMatchMemberActivityOutputSchema = z.object({
  userId: z.string().min(1),
  displayName: z.string().min(1),
  attempts: z.array(matchMemberAttemptSchema),
});

export const listMatchMemberActivityContract = oc
  .route({ method: 'GET', path: '/matches/{matchId}/members/{userId}/activity' })
  .input(listMatchMemberActivityInputSchema)
  .output(listMatchMemberActivityOutputSchema);

export type MatchMetric = z.infer<typeof matchMetricSchema>;
export type MatchScoringMode = z.infer<typeof matchScoringModeSchema>;
export type MatchStatus = z.infer<typeof matchStatusSchema>;
export type MatchWindow = z.infer<typeof matchWindowSchema>;
export type MatchDurationDays = z.infer<typeof matchDurationDaysSchema>;
export type MatchStanding = z.infer<typeof matchStandingSchema>;
export type MatchWeekly = z.infer<typeof matchWeeklySchema>;
export type MatchWeekPodiums = z.infer<typeof matchWeekPodiumsSchema>;
export type MatchHonorKind = z.infer<typeof matchHonorKindSchema>;
export type MatchHonor = z.infer<typeof matchHonorSchema>;
export type MatchBoard = z.infer<typeof matchBoardSchema>;
export type MatchInviteLink = z.infer<typeof matchInviteLinkSchema>;
export type CreateMatchInput = z.input<typeof createMatchInputSchema>;
/** Post-parse shape: `scoringMode` has its default applied, `crewId` may be absent. */
export type ResolvedCreateMatchInput = z.output<typeof createMatchInputSchema>;
export type CreateMatchOutput = z.infer<typeof createMatchOutputSchema>;
export type MatchPreview = z.infer<typeof matchPreviewSchema>;
export type PublicMatchInvitePreview = z.infer<typeof publicMatchInvitePreviewSchema>;
export type MatchListItem = z.infer<typeof matchListItemSchema>;
export type MatchMove = z.infer<typeof matchMoveSchema>;
export type ListMyMatchesOutput = z.infer<typeof listMyMatchesOutputSchema>;
export type ListLiveMatchesOutput = z.infer<typeof listLiveMatchesOutputSchema>;
export type PastGroupsSummaryOutput = z.infer<typeof pastGroupsSummaryOutputSchema>;
export type SubmitMatchAttemptInput = z.infer<typeof submitMatchAttemptInputSchema>;
export type ReactToMatchMemberInput = z.infer<typeof reactToMatchMemberInputSchema>;
export type ListMatchMemberActivityInput = z.infer<typeof listMatchMemberActivityInputSchema>;
export type ListMatchMemberActivityOutput = z.infer<typeof listMatchMemberActivityOutputSchema>;
export type MatchMemberAttempt = z.infer<typeof matchMemberAttemptSchema>;
