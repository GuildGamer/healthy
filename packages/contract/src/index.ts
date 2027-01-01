import { oc } from '@orpc/contract';
import { z } from 'zod';
import { deleteAccountOutputSchema } from './account-deletion.js';
import { listTipsContract } from './admin.js';
import {
  challengeCompletionKindSchema,
  challengeFrequencySchema,
  challengeIconSchema,
  healthCategorySchema,
  userChallengeStatusSchema,
} from './catalog-fields.js';
import {
  challengeCaptureSchema,
  deviceActivitySchema,
  deviceMetricSchema,
  healthLinkStatusSchema,
  updateHealthLinkInputSchema,
} from './challenge-capture.js';
import {
  challengeCarbsSchema,
  challengeDraftSchema,
  challengeGlucoseSchema,
  challengePeakFlowSchema,
  challengeProgressSchema,
  challengeSleepSchema,
  challengeWaterSchema,
  glucoseContextSchema,
  saveChallengeDraftInputSchema,
  waterUnitSchema,
} from './challenge-logging.js';
import { countryCodeSchema } from './country-code.js';
import { displayNameSchema } from './display-name.js';
import {
  leaveCrewContract,
  listAcquaintancesContract,
  listCrewsContract,
  renameCrewContract,
  saveCrewContract,
} from './crews.js';
import {
  trackAnalyticsEventContract,
  trackAnalyticsEventsBatchContract,
} from './analytics-events.js';
import { startCameraCountingContract } from './camera-counting.js';
import { getExperimentAssignmentContract } from './experiments.js';
import {
  cancelMatchContract,
  createMatchContract,
  getMatchContract,
  joinMatchContract,
  leaveMatchContract,
  getPastGroupsSummaryContract,
  listLiveMatchesContract,
  listMatchMemberActivityContract,
  listMyMatchesContract,
  matchListItemSchema,
  previewMatchContract,
  publicPreviewMatchContract,
  reactToMatchMemberContract,
  submitMatchAttemptContract,
} from './matches.js';
import { POSE_METRICS } from './match-board.js';
import {
  getMembershipOfferContract,
  syncApplePurchaseContract,
  syncGooglePurchaseContract,
} from './membership.js';
import { getPracticeTotalsContract, recordPracticeSessionContract } from './practice.js';
import { getPoseGateConfigContract, poseGateByMetricSchema } from './pose-gate.js';
import {
  activityProofClipSchema,
  blockUserContract,
  completeProofClipUploadContract,
  getProofClipContract,
  listMatchProofClipsContract,
  proofClipAudienceSchema,
  proofClipLimitsSchema,
  publicVerifyProofCodeContract,
  recordProofClipContract,
  removeProofClipContract,
  reportProofClipContract,
  requestProofClipUploadContract,
  reserveProofClipContract,
  setProofClipAudienceContract,
  unblockUserContract,
  verifyProofCodeContract,
} from './proof-clips.js';
import {
  getMetricPeriodStatsContract,
  getPeriodReportContract,
  getProgressDayContract,
  listProgressDaysContract,
} from './progress.js';
import { badgesContract } from './badges.js';
import { getTodayDetailsContract, todayDetailsSchema } from './today.js';

export {
  getTodayDetailsContract,
  todayDetailsSchema,
  todayOccurrenceDetailSchema,
} from './today.js';
export type { TodayDetails, TodayOccurrenceDetail } from './today.js';
export {
  ACCOUNT_DELETION_SUBSCRIPTION_RENEWING,
  accountDeletionBillingStoreSchema,
  accountDeletionRefusalSchema,
  deleteAccountOutputSchema,
  readAccountDeletionRefusal,
} from './account-deletion.js';
export type {
  AccountDeletionBillingStore,
  AccountDeletionRefusal,
  DeleteAccountOutput,
} from './account-deletion.js';

export {
  getMetricPeriodStatsContract,
  getMetricPeriodStatsInputSchema,
  getPeriodReportContract,
  getPeriodReportInputSchema,
  getProgressDayContract,
  getProgressDayInputSchema,
  listProgressDaysContract,
  metricPeriodBestDaySchema,
  metricPeriodSchema,
  metricPeriodStatsSchema,
  periodHighlightMetricSchema,
  periodReportPeriodSchema,
  periodReportSchema,
  photoCheckResolutionSchema,
  progressDayDetailSchema,
  progressDaySchema,
  progressDaysSchema,
} from './progress.js';
export type {
  GetMetricPeriodStatsInput,
  GetPeriodReportInput,
  GetProgressDayInput,
  MetricPeriod,
  MetricPeriodBestDay,
  MetricPeriodStats,
  PeriodReport,
  PeriodReportPeriod,
  PhotoCheckResolution,
  ProgressAdjustment,
  ProgressDay,
  ProgressDayChallenge,
  ProgressDayDetail,
  ProgressDays,
  ProgressDoneItem,
  ProgressContestSetItem,
  ProgressMissedPhotoCheck,
  ProgressPracticeItem,
  ProgressShareResult,
} from './progress.js';

export { challengeSpecIssue } from './challenge-spec.js';
export {
  contestSetActivityReason,
  getPracticeTotalsContract,
  practiceActivityReason,
  practiceSessionSchema,
  practiceTotalsSchema,
  recordPracticeSessionContract,
  recordPracticeSessionInputSchema,
} from './practice.js';
export {
  WORK_POINTS_PER_UNIT,
  isSensorWorkSource,
  isWorkoutMetric,
  measuredWorkAmount,
  workPointsFor,
} from './workout-points.js';
export type { WorkoutMetric } from './workout-points.js';
export type {
  PracticeSession,
  PracticeTotals,
  RecordPracticeSessionInput,
  RecordPracticeSessionOutput,
} from './practice.js';
export {
  ISO_COUNTRY_CODES,
  countryCodeSchema,
  isValidCountryCode,
  normalizeCountryCode,
  type CountryCode,
} from './country-code.js';
export {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH,
  displayNameSchema,
} from './display-name.js';
export {
  activityMeetsTarget,
  challengeCaptureKindSchema,
  challengeCaptureSchema,
  challengeTargetSchema,
  defaultCaptureKindFor,
  deviceActivitySchema,
  deviceActivitySourceSchema,
  deviceMetricSchema,
  emptyChallengeTarget,
  healthLinkStatusSchema,
  isDeviceCapture,
  DURATION_GOAL_MAX_MINUTES,
  DURATION_GOAL_MIN_MINUTES,
  durationGoalBounds,
  resolveEnrollmentTargetCount,
  resolveEnrollmentTargetDuration,
  selfReportCapture,
  toChallengeCapture,
  updateHealthLinkInputSchema,
  DEFAULT_WATER_GLASS_GOAL,
  waterGlassGoalFor,
} from './challenge-capture.js';
export {
  displayChallengeTitle,
  formatPoseChallengeTitle,
  formatPushupChallengeTitle,
} from './challenge-title.js';
export {
  compareChallengeCatalogOrder,
  compareChallengeSortOrder,
  DEFAULT_CHALLENGE_SORT_ORDER,
} from './challenge-sort.js';
export type { ChallengeSortable } from './challenge-sort.js';
export type {
  ChallengeCapture,
  ChallengeCaptureKind,
  ChallengeTarget,
  DeviceActivity,
  DeviceActivitySource,
  DeviceMetric,
  HealthLinkStatus,
  UpdateHealthLinkInput,
} from './challenge-capture.js';

export {
  DEFAULT_IN_PROGRESS_NUDGE_DELAY_MINUTES,
  IN_PROGRESS_NUDGE_DELAY_MAX,
  IN_PROGRESS_NUDGE_DELAY_MIN,
  assertDraftMatchesKind,
  challengeCarbsDraftSchema,
  challengeCarbsSchema,
  challengeDraftSchema,
  challengeGlucoseDraftSchema,
  challengeGlucoseSchema,
  challengePeakFlowDraftSchema,
  challengePeakFlowSchema,
  challengeProgressSchema,
  challengeSleepSchema,
  challengeVitalsDraftSchema,
  challengeWaterDraftSchema,
  challengeWaterSchema,
  fieldProgress,
  glucoseContextSchema,
  saveChallengeDraftInputSchema,
  waterUnitSchema,
} from './challenge-logging.js';
export type {
  ChallengeCarbs,
  ChallengeDraft,
  ChallengeFieldProgress,
  ChallengeGlucose,
  ChallengePeakFlow,
  ChallengeSleep,
  ChallengeWater,
  GlucoseContext,
  WaterUnit,
} from './challenge-logging.js';

export {
  DEFAULT_CHALLENGE_ICON,
  challengeCompletionKindSchema,
  challengeFrequencySchema,
  challengeIconSchema,
  healthCategorySchema,
  toChallengeIcon,
  userChallengeStatusSchema,
} from './catalog-fields.js';
export type {
  ChallengeCompletionKind,
  ChallengeFrequency,
  HealthCategory,
  UserChallengeStatus,
} from './catalog-fields.js';

export { adminCanManageAdmins, adminHasPermission, adminRoleSchema } from './admin-roles.js';
export type { AdminRoleName } from './admin-roles.js';

export { adminContract, listTipsContract } from './admin.js';
export {
  POSE_GATE_PUSHUPS_DEFAULTS,
  getPoseGateConfigContract,
  normalizePoseGateConfig,
  poseGateByMetricSchema,
  poseGateConfigSchema,
  poseGateMetricSchema,
  type AdminPoseGateSetting,
  type PoseGateByMetric,
  type PoseGateConfig,
  type PoseGateMetric,
  type UpsertAdminPoseGateSettingInput,
} from './pose-gate.js';
export type {
  AdminChallenge,
  AdminContract,
  AdminExperimentDetail,
  AdminExperimentListItem,
  AdminMeOutput,
  AdminMemberListItem,
  AdminMemberOutput,
  AdminMemberSummary,
  AdminOperator,
  AdminTip,
  AdminWaitlistEntry,
  AdjustAdminMemberPointsInput,
  InviteAdminInput,
  ListPublicTipsOutput,
  MembershipPlan,
  PublicTip,
  SetAdminMemberActiveInput,
  SetStagingTesterGrantEnabledInput,
  StagingTesterGrant,
  DeleteStagingTesterGrantInput,
  ListStagingTesterGrantsOutput,
  UpsertStagingTesterGrantInput,
  UpdateAdminChallengeInput,
  UpdateAdminExperimentWeightsInput,
  UpdateAdminTipInput,
  UpdateMembershipPlanInput,
  SendAdminNotificationInput,
  SendAdminNotificationOutput,
  UpsertAdminChallengeInput,
  UpsertAdminTipInput,
  UpsertMembershipPlanInput,
} from './admin.js';
export type {
  AdminAnalyticsRangeInput,
  AdminCatalogAnalytics,
  AdminEngagementAnalytics,
  AdminGrowthAnalytics,
  AdminMarketsAnalytics,
  AdminOverviewAnalytics,
  AdminPushDeliveriesAnalytics,
  AdminRemindersAnalytics,
} from './admin-analytics.js';
export {
  MEMBERSHIP_DEFAULT_MARKET,
  membershipCurrencySchema,
  membershipIntervalSchema,
  membershipPaymentMethodIdSchema,
  subscriptionProviderSchema,
  subscriptionStatusSchema,
} from './membership.js';
export { formatMembershipAmount, resolveMembershipMarketKey } from './membership-format.js';
export {
  FREE_CAMERA_COUNTING_STARTS,
  cameraCountingContextSchema,
  startCameraCountingContract,
  startCameraCountingInputSchema,
  startCameraCountingOutputSchema,
} from './camera-counting.js';
export type {
  CameraCountingContext,
  StartCameraCountingInput,
  StartCameraCountingOutput,
} from './camera-counting.js';
export type {
  MembershipCurrency,
  MembershipCurrentSubscription,
  MembershipInterval,
  MembershipOffer,
  MembershipOfferedPlan,
  MembershipPaymentMethodId,
  SubscriptionProvider,
  SubscriptionStatus,
  SyncApplePurchaseOutput,
  SyncGooglePurchaseInput,
  SyncGooglePurchaseOutput,
} from './membership.js';

export const challengeVitalsSchema = z.object({
  systolic: z.number().int().min(50).max(250),
  diastolic: z.number().int().min(30).max(180),
  pulse: z.number().int().min(30).max(220).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const healthOutputSchema = z.object({
  status: z.literal('ok'),
  service: z.string(),
  timestamp: z.string().datetime(),
});

const dayKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** The weekly streak: enough active days in a week keeps it going. */
export const weekStreakSchema = z.object({
  /** Weeks in a row. Still counts while a recovery can save it. */
  weeks: z.number().int().nonnegative(),
  bestWeeks: z.number().int().nonnegative(),
  /** Active days a week needs. */
  targetDays: z.number().int().positive(),
  /** This week, Monday to Sunday. */
  activeDayKeys: z.array(dayKeySchema),
  recoveriesLeft: z.number().int().nonnegative(),
  recoveriesPerMonth: z.number().int().nonnegative(),
  /**
   * Last week, when recoveries matter to it. `offered`: it fell short and the
   * next activity fills it. `used`: it was filled on `usedDayKey`.
   */
  recovery: z
    .object({
      state: z.enum(['offered', 'used']),
      /** Monday of the short week. */
      weekKey: dayKeySchema,
      activeDayKeys: z.array(dayKeySchema),
      days: z.number().int().positive(),
      usedDayKey: dayKeySchema.nullable(),
    })
    .nullable(),
  /** A run ended with last week, so this week starts a new one. */
  endedLastWeek: z.boolean(),
});

export const meOutputSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().nullable(),
  categories: z.array(healthCategorySchema),
  pointsBalance: z.number().int().nonnegative(),
  currentStreakDays: z.number().int().nonnegative(),
  /**
   * A run lasted until the day before yesterday and yesterday had no daily
   * completion. False again once today has one, or the next day starts.
   */
  streakLapsedYesterday: z.boolean(),
  /**
   * Longest unbroken run of days with a rewarded daily completion, ever.
   * Never below `currentStreakDays`, so a reset run still has its record.
   */
  bestStreakDays: z.number().int().nonnegative(),
  /**
   * What the app shows. The day counts above are for app builds from before
   * the streak counted weeks. Optional so an app talking to an older API works.
   */
  weekStreak: weekStreakSchema.optional(),
  /** IANA zone deciding when this user's challenge day rolls over. */
  timeZone: z.string(),
  /** ISO 3166-1 alpha-2. Null until chosen at sign-up or in profile. */
  countryCode: countryCodeSchema.nullable(),
  /** Public name. Falls back to a generated pseudonym until one is chosen. */
  displayName: z.string(),
  reminderEnabled: z.boolean(),
  /** Local wall-clock minutes past midnight, 0 to 1439. */
  reminderMinute: z.number().int().min(0).max(1439),
  evidenceRemindersEnabled: z.boolean(),
  promotionalMessagesEnabled: z.boolean(),
  showOnLeaderboard: z.boolean(),
  /** Pushes from groups: cheers, nudges, board moves, seats and joins. */
  groupNotificationsEnabled: z.boolean(),
  inProgressNudgeEnabled: z.boolean(),
  inProgressNudgeDelayMinutes: z.number().int().min(5).max(1_440),
  /** Whether this installation may read Health / Health Connect samples. */
  healthLinkStatus: healthLinkStatusSchema,
  /** Paid membership entitlements. Derived from the subscription domain. */
  hasMembership: z.boolean(),
  /**
   * Free camera-counting starts left for non-members. Null when membership is
   * active (unlimited). Walks do not consume these.
   */
  freeCameraStartsRemaining: z.number().int().nonnegative().nullable(),
  /** Reminder slots allowed per challenge for this member. */
  maxRemindersPerChallenge: z.number().int().positive(),
  /**
   * Who may watch new proof clips by default. Null until the person answers
   * the one-time sheet.
   */
  proofClipAudience: proofClipAudienceSchema.nullable(),
  /** Max duration and upload sizes for proof clips on this deployment. */
  proofClipLimits: proofClipLimitsSchema,
});

export const updateCategoriesInputSchema = z.object({
  categories: z.array(healthCategorySchema).min(1).max(healthCategorySchema.options.length),
});

export const updateTimeZoneInputSchema = z.object({
  timeZone: z.string().min(1).max(64),
});

export const updateCountryInputSchema = z.object({
  countryCode: countryCodeSchema,
});

/**
 * Deliberately narrow: a leaderboard is the first place users see each other,
 * so it carries a name and a score and nothing that identifies a real person.
 */
export const leaderboardEntrySchema = z.object({
  rank: z.number().int().positive(),
  displayName: z.string(),
  points: z.number().int(),
  isCurrentUser: z.boolean(),
});

export const leaderboardPeriodSchema = z.enum(['week', 'month', 'all']);

export const listLeaderboardInputSchema = z.object({
  period: leaderboardPeriodSchema.default('week'),
  category: healthCategorySchema.optional(),
});

export const listLeaderboardOutputSchema = z.object({
  /** ISO date of the Monday the current ranking period opened, in UTC. */
  weekStart: z.string(),
  period: leaderboardPeriodSchema,
  /** First day of the selected window, or null for all-time. */
  periodStart: z.string().nullable(),
  entries: z.array(leaderboardEntrySchema),
  /** Null until the caller has earned a point in this window. */
  currentUserRank: z.number().int().positive().nullable(),
  /**
   * The caller's rank in this window counting only points earned before the
   * current UTC day began — the same clock the windows are cut on — so the
   * difference from `currentUserRank` is how far today moved them. Null when
   * they had no rank then, are hidden, or today opened the window.
   */
  currentUserRankAtDayStart: z.number().int().positive().nullable(),
  currentUserPoints: z.number().int(),
  /**
   * False when the caller turned off “Show me on the leaderboard”.
   * Rank is then null and they never appear in `entries`.
   */
  currentUserVisible: z.boolean(),
  /**
   * The caller's own row with up to two people either side of it, ranked the
   * same way as `entries`. Empty while the caller has no rank.
   */
  aroundCurrentUser: z.array(leaderboardEntrySchema),
});

export const updateDisplayNameInputSchema = z.object({
  displayName: displayNameSchema,
});

/** Same cap the phone uses after the avatar resize. */
export const PROFILE_PHOTO_MAX_BASE64_LENGTH = 120_000;

export const profilePhotoMimeTypeSchema = z.enum(['image/jpeg', 'image/png']);

export const uploadProfilePhotoInputSchema = z.object({
  imageBase64: z.string().min(32).max(PROFILE_PHOTO_MAX_BASE64_LENGTH),
  mimeType: profilePhotoMimeTypeSchema,
});

export const uploadProfilePhotoOutputSchema = z.object({
  image: z.string().min(1),
});

export const removeProfilePhotoOutputSchema = z.object({
  image: z.null(),
});

export const updateReminderInputSchema = z.object({
  enabled: z.boolean(),
  reminderMinute: z.number().int().min(0).max(1439),
});

/** Full snapshot of the designed Profile notification and privacy toggles. */
export const updateNotificationSettingsInputSchema = z.object({
  reminderEnabled: z.boolean(),
  evidenceRemindersEnabled: z.boolean(),
  promotionalMessagesEnabled: z.boolean(),
  showOnLeaderboard: z.boolean(),
  /** Optional so app versions from before the switch keep saving; absent leaves it as stored. */
  groupNotificationsEnabled: z.boolean().optional(),
  inProgressNudgeEnabled: z.boolean(),
  inProgressNudgeDelayMinutes: z.number().int().min(5).max(1_440),
});

export const notificationKindSchema = z.enum([
  'reminder',
  'success',
  'evidence',
  'penalty',
  /** From another person rather than a clock — today, a crew seating you. */
  'social',
]);

/** Open surprise-photo window after a check-in or vitals completion. */
export const surpriseEvidenceRequestSchema = z.object({
  expiresAt: z.string().datetime(),
  windowSeconds: z.number().int().positive(),
  penaltyPoints: z.number().int().nonnegative(),
});

/**
 * Same keys as Expo push `data` — inbox taps reuse `hrefForPushData`.
 * Completion success rows also carry string fields that reopen
 * `/challenge/success` (title, points, streak, count, target, metric).
 */
export const notificationPayloadSchema = z
  .object({
    matchId: z.string().min(1),
    challengeId: z.string().min(1),
    destination: z.enum([
      'today',
      'challenges',
      'challenge',
      /** Friend-milestone CTA: open create with a seated acquaintance. */
      'match_create',
      /** Settled group: open the final board / result screen. */
      'match_result',
    ]),
    /** Occurrence id — opens the completion / share screen when present. */
    userChallengeId: z.string().min(1),
    /** Challenge display name for the share card (not the inbox title). */
    title: z.string().min(1),
    points: z.string().min(1),
    streak: z.string().min(1),
    count: z.string().min(1),
    target: z.string().min(1),
    /** `walk`, a camera-counted exercise, or `other` — all strings for Expo push `data`. */
    metric: z.enum(['walk', 'other', ...POSE_METRICS]),
  })
  .partial();

export const inboxNotificationSchema = z.object({
  id: z.string(),
  kind: notificationKindSchema,
  title: z.string(),
  body: z.string(),
  isRead: z.boolean(),
  createdAt: z.string().datetime(),
  /** Null/absent on older rows — those stay non-tappable in the inbox. */
  payload: notificationPayloadSchema.nullable().optional(),
});

export const listNotificationsOutputSchema = z.object({
  notifications: z.array(inboxNotificationSchema),
  unreadCount: z.number().int().nonnegative(),
});

export const markNotificationsReadOutputSchema = z.object({
  unreadCount: z.number().int().nonnegative(),
});

/** One nudge time on an enrolled challenge. */
export const challengeReminderSchema = z.object({
  id: z.string(),
  /** Local wall-clock minutes past midnight, 0 to 1439. */
  minuteOfDay: z.number().int().min(0).max(1439),
});

export const challengeRemindersOutputSchema = z.object({
  challengeId: z.string(),
  reminders: z.array(challengeReminderSchema),
});

export const addChallengeReminderInputSchema = z.object({
  challengeId: z.string().min(1),
  minuteOfDay: z.number().int().min(0).max(1439),
});

export const removeChallengeReminderInputSchema = z.object({
  reminderId: z.string().min(1),
});

export const devicePlatformSchema = z.enum(['ios', 'android']);

export const registerPushDeviceInputSchema = z.object({
  /** Expo push token for this installation, e.g. `ExponentPushToken[...]`. */
  expoPushToken: z.string().min(1).max(256),
  platform: devicePlatformSchema,
  /**
   * Stable id for this app install. When present, a new token for the same
   * install deactivates the previous one so rebuilds do not stack pushes.
   */
  installationId: z.string().min(1).max(128).optional(),
});

export const unregisterPushDeviceInputSchema = z.object({
  expoPushToken: z.string().min(1).max(256),
});

export const pushDeviceOutputSchema = z.object({
  expoPushToken: z.string(),
  platform: devicePlatformSchema,
  isActive: z.boolean(),
});

export const unregisterPushDeviceOutputSchema = z.object({
  success: z.literal(true),
});

export const todayChallengeSchema = z.object({
  id: z.string(),
  challengeId: z.string(),
  title: z.string(),
  description: z.string(),
  category: healthCategorySchema,
  rewardPoints: z.number().int().positive(),
  sortOrder: z.number().int().min(0).max(10_000),
  status: userChallengeStatusSchema,
  frequency: challengeFrequencySchema,
  completionKind: challengeCompletionKindSchema,
  instruction: z.string(),
  icon: challengeIconSchema,
  /**
   * First day of the period this occurrence belongs to: the day itself for
   * daily, the Monday for weekly, the 1st for monthly.
   */
  periodKey: z.string(),
  /** Present while a surprise photo window is still open. */
  evidenceRequest: surpriseEvidenceRequestSchema.nullable(),
  /** Partial log saved as the member types. Null until the first draft write. */
  draft: challengeDraftSchema.nullable(),
  /** Required fields filled / required fields. Check-in and gym photo are 0/1. */
  progress: challengeProgressSchema,
  /** How this challenge expects proof — independent of completionKind. */
  capture: challengeCaptureSchema,
});

export const listTodayChallengesOutputSchema = z.object({
  dayKey: z.string(),
  challenges: z.array(todayChallengeSchema),
  completedCount: z.number().int().nonnegative(),
  totalCount: z.number().int().nonnegative(),
});

/**
 * One authenticated round-trip for Today's critical path: profile, due
 * challenges, the per-card detail that fills the deck, and the live groups
 * dealt on top of it. `liveGroups` is optional so older servers still parse.
 */
export const homeBootstrapOutputSchema = z.object({
  me: meOutputSchema,
  today: listTodayChallengesOutputSchema,
  details: todayDetailsSchema,
  poseGate: poseGateByMetricSchema,
  liveGroups: z.array(matchListItemSchema).optional(),
});

/** A catalog challenge paired with the caller's opt-in state for it. */
export const catalogChallengeSchema = z.object({
  challengeId: z.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  category: healthCategorySchema,
  rewardPoints: z.number().int().positive(),
  sortOrder: z.number().int().min(0).max(10_000),
  frequency: challengeFrequencySchema,
  completionKind: challengeCompletionKindSchema,
  instruction: z.string(),
  icon: challengeIconSchema,
  isEnrolled: z.boolean(),
  /** True when this challenge needs membership to enroll. */
  requiresMembership: z.boolean(),
  /** True when the caller cannot enroll without upgrading. */
  isLocked: z.boolean(),
  /** Empty unless enrolled; the times this challenge nudges at. */
  reminders: z.array(challengeReminderSchema),
  capture: challengeCaptureSchema,
});

export const challengeCatalogOutputSchema = z.object({
  challenges: z.array(catalogChallengeSchema),
  enrolledCount: z.number().int().nonnegative(),
  hasMembership: z.boolean(),
  maxRemindersPerChallenge: z.number().int().positive(),
});

/**
 * A challenge someone is enrolled in when they pick its condition. Public and
 * the same for everyone, so the first screen can preview a day before there is
 * an account.
 */
export const starterChallengeSchema = z.object({
  challengeId: z.string(),
  title: z.string(),
  description: z.string(),
  category: healthCategorySchema,
  /** True for challenges everyone gets, whichever conditions they pick. */
  isUniversal: z.boolean(),
  completionKind: challengeCompletionKindSchema,
  capture: challengeCaptureSchema,
});

export const listStarterChallengesOutputSchema = z.object({
  challenges: z.array(starterChallengeSchema),
});

export const setChallengeEnrollmentInputSchema = z.object({
  challengeId: z.string().min(1),
  isEnrolled: z.boolean(),
  /** Omit to keep the catalog default, or the cadence already chosen. */
  frequency: challengeFrequencySchema.optional(),
  /** Omit to keep the catalog default, or the count already chosen. */
  targetCount: z.number().int().positive().max(200_000).optional(),
  /**
   * Omit to keep the catalog default, or the minutes already chosen. Only a
   * timed challenge takes one; the server checks it against `durationGoalBounds`.
   */
  targetDurationMinutes: z.number().int().positive().max(1_440).optional(),
});

export const startChallengeInputSchema = z.object({
  userChallengeId: z.string().min(1),
});

/** Starting only moves the assignment along; points are awarded on completion. */
export const startChallengeOutputSchema = z.object({
  challenge: todayChallengeSchema,
});

/** JPEG or PNG, base64. The API validates; gym finishes also store the image for share. */
export const challengeEvidenceSchema = z.object({
  mimeType: z.enum(['image/jpeg', 'image/png']),
  imageBase64: z.string().min(32).max(2_000_000),
});

export const getGymSharePhotoInputSchema = z.object({
  userChallengeId: z.string().min(1),
});

export const getGymSharePhotoOutputSchema = z.object({
  /** Short-lived owner URL, or null when missing, expired, or not yours. */
  photoUrl: z.string().url().nullable(),
});

export const getActivityRunInputSchema = z.object({
  userChallengeId: z.string().min(1),
});

export const getActivityRunOutputSchema = z.object({
  /**
   * Consecutive days this challenge was finished (rewarded, daily), ending on
   * the finish asked about. Zero when there is no run to show: not yours, not
   * finished, not a daily, or a penalised finish. Never the account-wide streak.
   */
  runDays: z.number().int().nonnegative(),
});

export const getBestSetInputSchema = z.object({
  metric: deviceMetricSchema,
});

export const getBestSetOutputSchema = z.object({
  /** Max single-session measured amount for this metric, or null when none. */
  bestSet: z.number().int().nonnegative().nullable(),
});

export const completeChallengeInputSchema = z.object({
  userChallengeId: z.string().min(1),
  vitals: challengeVitalsSchema.optional(),
  evidence: challengeEvidenceSchema.optional(),
  glucose: challengeGlucoseSchema.optional(),
  peakFlow: challengePeakFlowSchema.optional(),
  water: challengeWaterSchema.optional(),
  carbs: challengeCarbsSchema.optional(),
  sleep: challengeSleepSchema.optional(),
  deviceActivity: deviceActivitySchema.optional(),
});

export const completeChallengeOutputSchema = z.object({
  challenge: todayChallengeSchema,
  pointsBalance: z.number().int().nonnegative(),
  currentStreakDays: z.number().int().nonnegative(),
  /**
   * Points this finish awarded. Pose and walk finishes pay work points for
   * the measured set; other challenges still pay the catalog reward.
   */
  pointsAwarded: z.number().int().nonnegative(),
  /** Null unless this completion opened or is still waiting on a surprise photo. */
  evidenceRequest: surpriseEvidenceRequestSchema.nullable(),
  penaltyApplied: z.number().int().nonnegative(),
});

export const skipChallengeEvidenceInputSchema = z.object({
  userChallengeId: z.string().min(1),
});

export const activityItemKindSchema = z.enum(['points', 'practice']);

export const activityItemSchema = z.object({
  id: z.string(),
  /** Points moved. Zero on a `practice` row; the work award is a ledger row. */
  delta: z.number().int(),
  reason: z.string(),
  createdAt: z.string().datetime(),
  kind: activityItemKindSchema,
  /** Reps behind a `practice` row. Null on the points ledger. */
  count: z.number().int().nonnegative().nullable(),
});

export const listActivityOutputSchema = z.object({
  items: z.array(activityItemSchema),
});

export const challengeHistoryOutcomeSchema = z.enum(['rewarded', 'penalized']);

export const challengeHistoryEvidenceSchema = z.enum(['submitted', 'skipped', 'expired']);

export const challengeHistoryLogSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('check_in') }),
  z.object({
    kind: z.literal('vitals_bp'),
    systolic: z.number().int(),
    diastolic: z.number().int(),
    pulse: z.number().int().nullable(),
    notes: z.string().nullable(),
  }),
  z.object({
    kind: z.literal('glucose'),
    mmolL: z.number(),
    context: glucoseContextSchema,
  }),
  z.object({
    kind: z.literal('peak_flow'),
    bestLitresPerMinute: z.number().int(),
  }),
  z.object({
    kind: z.literal('water'),
    amount: z.number().int(),
    unit: waterUnitSchema,
  }),
  z.object({
    kind: z.literal('carbs'),
    grams: z.number().int().nullable(),
    note: z.string().nullable(),
  }),
  z.object({
    kind: z.literal('sleep'),
    wentToBedAt: z.string().datetime({ offset: true }),
    wokeUpAt: z.string().datetime({ offset: true }),
    durationMinutes: z.number().int().positive(),
    rested: z.number().int().min(1).max(5).nullable(),
  }),
  z.object({ kind: z.literal('evidence_photo') }),
  z.object({
    kind: z.literal('device'),
    metric: deviceMetricSchema,
    durationSeconds: z.number().int().nullable(),
    distanceMeters: z.number().int().nullable(),
    count: z.number().int().nullable(),
  }),
]);

export const challengeHistoryEntrySchema = z.object({
  id: z.string(),
  periodKey: z.string(),
  completedAt: z.string().datetime(),
  outcome: challengeHistoryOutcomeSchema,
  pointsDelta: z.number().int(),
  log: challengeHistoryLogSchema.nullable(),
  evidence: challengeHistoryEvidenceSchema.nullable(),
  proofClip: activityProofClipSchema.nullable(),
});

export const listChallengeHistoryInputSchema = z.object({
  challengeId: z.string().min(1),
});

export const listChallengeHistoryOutputSchema = z.object({
  challengeId: z.string(),
  entries: z.array(challengeHistoryEntrySchema),
});

export const healthContract = oc
  .route({ method: 'GET', path: '/health' })
  .output(healthOutputSchema);

export const meContract = oc.route({ method: 'GET', path: '/me' }).output(meOutputSchema);

export const updateCategoriesContract = oc
  .route({ method: 'PUT', path: '/me/categories' })
  .input(updateCategoriesInputSchema)
  .output(meOutputSchema);

export const updateTimeZoneContract = oc
  .route({ method: 'PUT', path: '/me/timezone' })
  .input(updateTimeZoneInputSchema)
  .output(meOutputSchema);

export const updateCountryContract = oc
  .route({ method: 'PUT', path: '/me/country' })
  .input(updateCountryInputSchema)
  .output(meOutputSchema);

export const listLeaderboardContract = oc
  .route({ method: 'GET', path: '/leaderboard' })
  .input(listLeaderboardInputSchema)
  .output(listLeaderboardOutputSchema);

export const updateDisplayNameContract = oc
  .route({ method: 'PUT', path: '/me/display-name' })
  .input(updateDisplayNameInputSchema)
  .output(meOutputSchema);

export const uploadProfilePhotoContract = oc
  .route({ method: 'POST', path: '/me/profile-photo' })
  .input(uploadProfilePhotoInputSchema)
  .output(uploadProfilePhotoOutputSchema);

export const removeProfilePhotoContract = oc
  .route({ method: 'DELETE', path: '/me/profile-photo' })
  .output(removeProfilePhotoOutputSchema);

export const updateReminderContract = oc
  .route({ method: 'PUT', path: '/me/reminder' })
  .input(updateReminderInputSchema)
  .output(meOutputSchema);

export const updateNotificationSettingsContract = oc
  .route({ method: 'PUT', path: '/me/notification-settings' })
  .input(updateNotificationSettingsInputSchema)
  .output(meOutputSchema);

/** Signed-in only. Refused with `accountDeletionRefusalSchema` data while a store plan renews. */
export const deleteAccountContract = oc
  .route({ method: 'POST', path: '/me/delete' })
  .output(deleteAccountOutputSchema);

export const updateHealthLinkContract = oc
  .route({ method: 'PUT', path: '/me/health-link' })
  .input(updateHealthLinkInputSchema)
  .output(meOutputSchema);

export const updateProofClipAudienceInputSchema = z.object({
  audience: proofClipAudienceSchema,
});

export const updateProofClipAudienceContract = oc
  .route({ method: 'PUT', path: '/me/proof-clip-audience' })
  .input(updateProofClipAudienceInputSchema)
  .output(meOutputSchema);

export const listNotificationsContract = oc
  .route({ method: 'GET', path: '/notifications' })
  .output(listNotificationsOutputSchema);

export const markNotificationsReadContract = oc
  .route({ method: 'POST', path: '/notifications/read' })
  .output(markNotificationsReadOutputSchema);

export const listTodayChallengesContract = oc
  .route({ method: 'GET', path: '/challenges/today' })
  .output(listTodayChallengesOutputSchema);

export const getHomeBootstrapContract = oc
  .route({ method: 'GET', path: '/home/bootstrap' })
  .output(homeBootstrapOutputSchema);

export const startChallengeContract = oc
  .route({ method: 'POST', path: '/challenges/start' })
  .input(startChallengeInputSchema)
  .output(startChallengeOutputSchema);

export const completeChallengeContract = oc
  .route({ method: 'POST', path: '/challenges/complete' })
  .input(completeChallengeInputSchema)
  .output(completeChallengeOutputSchema);

export const skipChallengeEvidenceContract = oc
  .route({ method: 'POST', path: '/challenges/evidence/skip' })
  .input(skipChallengeEvidenceInputSchema)
  .output(completeChallengeOutputSchema);

export const saveChallengeDraftContract = oc
  .route({ method: 'PUT', path: '/challenges/draft' })
  .input(saveChallengeDraftInputSchema)
  .output(startChallengeOutputSchema);

export const listChallengeCatalogContract = oc
  .route({ method: 'GET', path: '/challenges/catalog' })
  .output(challengeCatalogOutputSchema);

/** Public: no account needed, and nothing personal in the response. */
export const listStarterChallengesContract = oc
  .route({ method: 'GET', path: '/challenges/starter' })
  .output(listStarterChallengesOutputSchema);

export const setChallengeEnrollmentContract = oc
  .route({ method: 'PUT', path: '/challenges/enrollment' })
  .input(setChallengeEnrollmentInputSchema)
  .output(challengeCatalogOutputSchema);

export const keepChallengeInputSchema = z.object({ challengeId: z.string().min(1) });

/** "Keep it", when we asked about an activity left alone. */
export const keepChallengeContract = oc
  .route({ method: 'POST', path: '/challenges/enrollment/keep' })
  .input(keepChallengeInputSchema)
  .output(z.object({ isKept: z.literal(true) }));

export const addChallengeReminderContract = oc
  .route({ method: 'POST', path: '/challenges/reminders' })
  .input(addChallengeReminderInputSchema)
  .output(challengeRemindersOutputSchema);

export const removeChallengeReminderContract = oc
  .route({ method: 'DELETE', path: '/challenges/reminders' })
  .input(removeChallengeReminderInputSchema)
  .output(challengeRemindersOutputSchema);

export const registerPushDeviceContract = oc
  .route({ method: 'POST', path: '/me/push-devices' })
  .input(registerPushDeviceInputSchema)
  .output(pushDeviceOutputSchema);

export const unregisterPushDeviceContract = oc
  .route({ method: 'DELETE', path: '/me/push-devices' })
  .input(unregisterPushDeviceInputSchema)
  .output(unregisterPushDeviceOutputSchema);

export const listActivityContract = oc
  .route({ method: 'GET', path: '/activity' })
  .output(listActivityOutputSchema);

export const listChallengeHistoryContract = oc
  .route({ method: 'GET', path: '/challenges/history' })
  .input(listChallengeHistoryInputSchema)
  .output(listChallengeHistoryOutputSchema);

export const getGymSharePhotoContract = oc
  .route({ method: 'GET', path: '/challenges/gym-photo' })
  .input(getGymSharePhotoInputSchema)
  .output(getGymSharePhotoOutputSchema);

export const getActivityRunContract = oc
  .route({ method: 'GET', path: '/challenges/activity-run' })
  .input(getActivityRunInputSchema)
  .output(getActivityRunOutputSchema);

export const getBestSetContract = oc
  .route({ method: 'GET', path: '/challenges/best-set' })
  .input(getBestSetInputSchema)
  .output(getBestSetOutputSchema);

export const waitlistInputSchema = z.object({
  email: z.string().email(),
  source: z.string().max(100).optional(),
});

export const waitlistOutputSchema = z.object({
  id: z.string(),
  email: z.string().email(),
});

export const waitlistContract = oc
  .route({ method: 'POST', path: '/waitlist' })
  .input(waitlistInputSchema)
  .output(waitlistOutputSchema);

export const appContract = {
  health: healthContract,
  me: meContract,
  updateCategories: updateCategoriesContract,
  updateTimeZone: updateTimeZoneContract,
  updateCountry: updateCountryContract,
  updateReminder: updateReminderContract,
  updateNotificationSettings: updateNotificationSettingsContract,
  updateHealthLink: updateHealthLinkContract,
  updateProofClipAudience: updateProofClipAudienceContract,
  deleteAccount: deleteAccountContract,
  updateDisplayName: updateDisplayNameContract,
  uploadProfilePhoto: uploadProfilePhotoContract,
  removeProfilePhoto: removeProfilePhotoContract,
  listNotifications: listNotificationsContract,
  markNotificationsRead: markNotificationsReadContract,
  listLeaderboard: listLeaderboardContract,
  listTodayChallenges: listTodayChallengesContract,
  listChallengeCatalog: listChallengeCatalogContract,
  listStarterChallenges: listStarterChallengesContract,
  setChallengeEnrollment: setChallengeEnrollmentContract,
  keepChallenge: keepChallengeContract,
  addChallengeReminder: addChallengeReminderContract,
  removeChallengeReminder: removeChallengeReminderContract,
  registerPushDevice: registerPushDeviceContract,
  unregisterPushDevice: unregisterPushDeviceContract,
  startChallenge: startChallengeContract,
  startCameraCounting: startCameraCountingContract,
  completeChallenge: completeChallengeContract,
  skipChallengeEvidence: skipChallengeEvidenceContract,
  saveChallengeDraft: saveChallengeDraftContract,
  listActivity: listActivityContract,
  listChallengeHistory: listChallengeHistoryContract,
  getGymSharePhoto: getGymSharePhotoContract,
  getActivityRun: getActivityRunContract,
  getBestSet: getBestSetContract,
  waitlist: waitlistContract,
  listTips: listTipsContract,
  getMembershipOffer: getMembershipOfferContract,
  syncApplePurchase: syncApplePurchaseContract,
  syncGooglePurchase: syncGooglePurchaseContract,
  createMatch: createMatchContract,
  listMyMatches: listMyMatchesContract,
  listLiveMatches: listLiveMatchesContract,
  getPastGroupsSummary: getPastGroupsSummaryContract,
  previewMatch: previewMatchContract,
  publicPreviewMatch: publicPreviewMatchContract,
  joinMatch: joinMatchContract,
  getMatch: getMatchContract,
  submitMatchAttempt: submitMatchAttemptContract,
  cancelMatch: cancelMatchContract,
  reactToMatchMember: reactToMatchMemberContract,
  leaveMatch: leaveMatchContract,
  listMatchMemberActivity: listMatchMemberActivityContract,
  getExperimentAssignment: getExperimentAssignmentContract,
  trackAnalyticsEvent: trackAnalyticsEventContract,
  trackAnalyticsEventsBatch: trackAnalyticsEventsBatchContract,
  listCrews: listCrewsContract,
  listAcquaintances: listAcquaintancesContract,
  saveCrew: saveCrewContract,
  renameCrew: renameCrewContract,
  leaveCrew: leaveCrewContract,
  recordPracticeSession: recordPracticeSessionContract,
  getPracticeTotals: getPracticeTotalsContract,
  getTodayDetails: getTodayDetailsContract,
  getHomeBootstrap: getHomeBootstrapContract,
  getPoseGateConfig: getPoseGateConfigContract,
  listProgressDays: listProgressDaysContract,
  getProgressDay: getProgressDayContract,
  getPeriodReport: getPeriodReportContract,
  getMetricPeriodStats: getMetricPeriodStatsContract,
  reserveProofClip: reserveProofClipContract,
  recordProofClip: recordProofClipContract,
  requestProofClipUpload: requestProofClipUploadContract,
  completeProofClipUpload: completeProofClipUploadContract,
  setProofClipAudience: setProofClipAudienceContract,
  getProofClip: getProofClipContract,
  listMatchProofClips: listMatchProofClipsContract,
  verifyProofCode: verifyProofCodeContract,
  publicVerifyProofCode: publicVerifyProofCodeContract,
  removeProofClip: removeProofClipContract,
  reportProofClip: reportProofClipContract,
  blockUser: blockUserContract,
  unblockUser: unblockUserContract,
  badges: badgesContract,
};

export type AppContract = typeof appContract;
export type HealthOutput = z.infer<typeof healthOutputSchema>;
export type MeOutput = z.infer<typeof meOutputSchema>;
export type WeekStreak = z.infer<typeof weekStreakSchema>;
export type UpdateCategoriesInput = z.infer<typeof updateCategoriesInputSchema>;
export type UpdateTimeZoneInput = z.infer<typeof updateTimeZoneInputSchema>;
export type UpdateCountryInput = z.infer<typeof updateCountryInputSchema>;
export type UpdateReminderInput = z.infer<typeof updateReminderInputSchema>;
export type UpdateNotificationSettingsInput = z.infer<typeof updateNotificationSettingsInputSchema>;
export type NotificationKind = z.infer<typeof notificationKindSchema>;
export type NotificationPayload = z.infer<typeof notificationPayloadSchema>;
export type InboxNotification = z.infer<typeof inboxNotificationSchema>;
export type ListNotificationsOutput = z.infer<typeof listNotificationsOutputSchema>;
export type MarkNotificationsReadOutput = z.infer<typeof markNotificationsReadOutputSchema>;
export type UpdateDisplayNameInput = z.infer<typeof updateDisplayNameInputSchema>;
export type UploadProfilePhotoInput = z.infer<typeof uploadProfilePhotoInputSchema>;
export type UploadProfilePhotoOutput = z.infer<typeof uploadProfilePhotoOutputSchema>;
export type RemoveProfilePhotoOutput = z.infer<typeof removeProfilePhotoOutputSchema>;
export type ProfilePhotoMimeType = z.infer<typeof profilePhotoMimeTypeSchema>;
export type LeaderboardEntry = z.infer<typeof leaderboardEntrySchema>;
export type LeaderboardPeriod = z.infer<typeof leaderboardPeriodSchema>;
export type ListLeaderboardInput = z.input<typeof listLeaderboardInputSchema>;
export type ListLeaderboardOutput = z.infer<typeof listLeaderboardOutputSchema>;
export type ChallengeVitals = z.infer<typeof challengeVitalsSchema>;
export type ChallengeEvidence = z.infer<typeof challengeEvidenceSchema>;
export type SaveChallengeDraftInput = z.infer<typeof saveChallengeDraftInputSchema>;
export type TodayChallenge = z.infer<typeof todayChallengeSchema>;
export type CatalogChallenge = z.infer<typeof catalogChallengeSchema>;
export type StarterChallenge = z.infer<typeof starterChallengeSchema>;
export type ListStarterChallengesOutput = z.infer<typeof listStarterChallengesOutputSchema>;
export type ChallengeCatalogOutput = z.infer<typeof challengeCatalogOutputSchema>;
export type SetChallengeEnrollmentInput = z.infer<typeof setChallengeEnrollmentInputSchema>;
export type ListTodayChallengesOutput = z.infer<typeof listTodayChallengesOutputSchema>;
export type HomeBootstrapOutput = z.infer<typeof homeBootstrapOutputSchema>;
export type StartChallengeInput = z.infer<typeof startChallengeInputSchema>;
export type StartChallengeOutput = z.infer<typeof startChallengeOutputSchema>;
export type CompleteChallengeInput = z.infer<typeof completeChallengeInputSchema>;
export type CompleteChallengeOutput = z.infer<typeof completeChallengeOutputSchema>;
export type SurpriseEvidenceRequest = z.infer<typeof surpriseEvidenceRequestSchema>;
export type SkipChallengeEvidenceInput = z.infer<typeof skipChallengeEvidenceInputSchema>;
export type ActivityItem = z.infer<typeof activityItemSchema>;
export type ListActivityOutput = z.infer<typeof listActivityOutputSchema>;
export type ChallengeHistoryOutcome = z.infer<typeof challengeHistoryOutcomeSchema>;
export type ChallengeHistoryEvidence = z.infer<typeof challengeHistoryEvidenceSchema>;
export type ChallengeHistoryLog = z.infer<typeof challengeHistoryLogSchema>;
export type ChallengeHistoryEntry = z.infer<typeof challengeHistoryEntrySchema>;
export type ListChallengeHistoryInput = z.input<typeof listChallengeHistoryInputSchema>;
export type ListChallengeHistoryOutput = z.infer<typeof listChallengeHistoryOutputSchema>;
export type GetGymSharePhotoInput = z.input<typeof getGymSharePhotoInputSchema>;
export type GetGymSharePhotoOutput = z.infer<typeof getGymSharePhotoOutputSchema>;
export type GetActivityRunInput = z.input<typeof getActivityRunInputSchema>;
export type GetActivityRunOutput = z.infer<typeof getActivityRunOutputSchema>;
export type GetBestSetInput = z.input<typeof getBestSetInputSchema>;
export type GetBestSetOutput = z.infer<typeof getBestSetOutputSchema>;
export type WaitlistInput = z.infer<typeof waitlistInputSchema>;
export type WaitlistOutput = z.infer<typeof waitlistOutputSchema>;
export type ChallengeReminder = z.infer<typeof challengeReminderSchema>;
export type ChallengeRemindersOutput = z.infer<typeof challengeRemindersOutputSchema>;
export type AddChallengeReminderInput = z.infer<typeof addChallengeReminderInputSchema>;
export type RemoveChallengeReminderInput = z.infer<typeof removeChallengeReminderInputSchema>;
export type RegisterPushDeviceInput = z.infer<typeof registerPushDeviceInputSchema>;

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
  MATCH_PRESET_DAYS,
  MATCH_WINDOWS_BY_SCORING_MODE,
  POSE_METRICS,
  REPORT_STATS_METRICS,
  formatMatchMetricScore,
  isLengthAllowedForScoringMode,
  isPoseMetric,
  isScoringModeAllowedForMetric,
  isWindowAllowedForScoringMode,
  matchContestTitle,
  matchGroupPhrase,
  matchHonorKindSchema,
  matchHonorSchema,
  matchInviteUrl,
  matchLengthDays,
  matchNudgePush,
  matchScoreUnit,
  MATCH_WEEKLY_MIN_DAYS,
  matchTimeLeft,
  matchWindowLength,
  resolveMatchLength,
} from './matches.js';
export type {
  CreateMatchInput,
  CreateMatchOutput,
  ListMatchMemberActivityInput,
  ListMatchMemberActivityOutput,
  ListLiveMatchesOutput,
  ListMyMatchesOutput,
  PastGroupsSummaryOutput,
  MatchAttemptSource,
  MatchBoard,
  MatchDailyScope,
  MatchDayStrip,
  MatchDurationDays,
  MatchHonor,
  MatchHonorKind,
  MatchInviteLink,
  MatchLength,
  MatchListItem,
  MatchMemberAttempt,
  MatchMetric,
  MatchMove,
  MatchPreview,
  MatchPushCopy,
  MatchReactionKind,
  MatchReactionReceived,
  MatchReactionSent,
  MatchScoringMode,
  MatchStanding,
  MatchStatus,
  MatchWindow,
  PublicMatchInvitePreview,
  MatchWeekly,
  MatchWeekPodiums,
  MatchWeekStanding,
  ReactToMatchMemberInput,
  ResolvedCreateMatchInput,
  SubmitMatchAttemptInput,
} from './matches.js';

export {
  listMatchMemberActivityContract,
  listMatchMemberActivityInputSchema,
  listMatchMemberActivityOutputSchema,
  matchMemberAttemptSchema,
} from './matches.js';

export {
  ANALYTICS_EVENT_NAMES,
  ANALYTICS_EVENT_PROPERTIES,
  analyticsEventContextSchema,
  analyticsEventNameSchema,
  trackAnalyticsEventContract,
  trackAnalyticsEventsBatchContract,
} from './analytics-events.js';
export type {
  AnalyticsEventContext,
  AnalyticsEventName,
  AnalyticsEventProperties,
  TrackAnalyticsEventInput,
} from './analytics-events.js';

export {
  EXPERIMENT_KEYS,
  experimentAssignmentSchema,
  experimentKeySchema,
  experimentStatusSchema,
  getExperimentAssignmentContract,
} from './experiments.js';
export type { ExperimentAssignment, ExperimentKey, ExperimentStatus } from './experiments.js';

export {
  CREW_NAME_MAX,
  acquaintanceSchema,
  crewLabel,
  crewNameSchema,
  crewSchema,
  listAcquaintancesContract,
} from './crews.js';
export type {
  Acquaintance,
  Crew,
  CrewIdInput,
  ListAcquaintancesOutput,
  ListCrewsOutput,
  RenameCrewInput,
  SaveCrewInput,
  SaveCrewOutput,
} from './crews.js';

export {
  PROOF_CLIP_DEFAULT_BIT_RATE,
  PROOF_CLIP_DEFAULT_ENCODING,
  PROOF_CLIP_DEFAULT_FRAME_RATE,
  PROOF_CLIP_DEFAULT_HEIGHT,
  PROOF_CLIP_DEFAULT_WIDTH,
  PROOF_CLIP_ENCODING_BIT_RATE_MAX,
  PROOF_CLIP_ENCODING_BIT_RATE_MIN,
  PROOF_CLIP_ENCODING_FRAME_RATE_MAX,
  PROOF_CLIP_ENCODING_FRAME_RATE_MIN,
  PROOF_CLIP_ENCODING_HEIGHT_MAX,
  PROOF_CLIP_ENCODING_HEIGHT_MIN,
  PROOF_CLIP_ENCODING_WIDTH_MAX,
  PROOF_CLIP_ENCODING_WIDTH_MIN,
  PROOF_CLIP_GROUP_RETENTION_DAYS,
  PROOF_CLIP_HARD_RETENTION_DAYS,
  PROOF_CLIP_MAX_BYTES,
  PROOF_CLIP_MAX_DURATION_SECONDS,
  PROOF_CLIP_POSTER_MAX_BYTES,
  PROOF_CLIP_RESERVE_WINDOW_MINUTES,
  PROOF_CLIP_SIGNED_URL_TTL_SECONDS,
  PROOF_CLIP_SOLO_RETENTION_DAYS,
  PROOF_CODE_ALPHABET,
  PROOF_CODE_BODY_LENGTH,
  formatProofCode,
  isValidProofCode,
  mintProofCode,
  normaliseProofCode,
  proofCodeCheckCharacter,
  toDisplayProofCode,
  audienceFromVisibility,
  resolveProofClipUploadIntent,
  blockUserContract,
  completeProofClipUploadContract,
  getProofClipContract,
  listMatchProofClipsContract,
  publicVerifyProofCodeContract,
  recordProofClipContract,
  removeProofClipContract,
  reportProofClipContract,
  requestProofClipUploadContract,
  reserveProofClipContract,
  setProofClipAudienceContract,
  unblockUserContract,
  verifyProofCodeContract,
  proofClipAudienceSchema,
  proofClipEncodingSchema,
  proofClipLimitsSchema,
} from './proof-clips.js';
export type {
  ActivityProofClip,
  ProofClip,
  ProofClipAudience,
  ProofClipEncoding,
  ProofClipReportReason,
  ProofClipStatus,
  ProofClipVisibility,
  RecordProofClipInput,
  ReserveProofClipInput,
  ReserveProofClipOutput,
  SetProofClipAudienceInput,
  VerifyProofCodeOutput,
} from './proof-clips.js';

export {
  BADGE_ACTIVE_IDS,
  BADGE_CATALOGUE,
  BADGE_RARITY_MIN_ACTIVE_MEMBERS,
  isBadgeActive,
  badgeArtSchema,
  badgeAwardSourceKindSchema,
  badgeDefinitionById,
  badgeDefinitionSchema,
  badgeGroupSchema,
  badgeIdSchema,
  badgeKindSchema,
  badgeLevelsSchema,
  badgeShapeSchema,
  badgeToneSchema,
  badgesBookContract,
  badgesContract,
  badgesDetailContract,
  badgesMarkSeenContract,
  badgesPendingContract,
  badgesPersonalBestContract,
  badgesPinContract,
} from './badges.js';
export type {
  BadgeArt,
  BadgeAwardSourceKind,
  BadgeBookEntry,
  BadgeBookHiddenSlot,
  BadgeBookSlot,
  BadgeDefinition,
  BadgeGroup,
  BadgeId,
  BadgeKind,
  BadgeLevels,
  BadgePendingEvent,
  BadgeProgress,
  BadgeRarity,
  BadgeRarityBand,
  BadgeShape,
  BadgeTone,
  BadgesBookOutput,
  BadgesDetailInput,
  BadgesDetailOutput,
  BadgesMarkSeenInput,
  BadgesMarkSeenOutput,
  BadgesPendingOutput,
  BadgesPersonalBestInput,
  BadgesPersonalBestOutput,
  BadgesPinInput,
  BadgesPinOutput,
} from './badges.js';
