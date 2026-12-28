import type { HealthCategory, HealthLinkStatus, ProofClipAudience } from '@product/db';

/** Profile fields `/me` reads, loaded once for home bootstrap. */
export type MeProfileRow = {
  healthCategories: HealthCategory[];
  pointsBalance: number;
  currentStreakDays: number;
  bestStreakDays: number;
  lastActiveDayKey: string | null;
  currentStreakWeeks: number;
  bestStreakWeeks: number;
  streakWeekKey: string | null;
  timeZone: string;
  countryCode: string | null;
  displayName: string | null;
  reminderEnabled: boolean;
  reminderMinute: number;
  evidenceRemindersEnabled: boolean;
  promotionalMessagesEnabled: boolean;
  showOnLeaderboard: boolean;
  groupNotificationsEnabled: boolean;
  inProgressNudgeEnabled: boolean;
  inProgressNudgeDelayMinutes: number;
  healthLinkStatus: HealthLinkStatus;
  membershipActive: boolean;
  proofClipAudience: ProofClipAudience | null;
};

export type HomeBootstrapSnapshot = {
  profile: MeProfileRow | null;
  membershipActive: boolean;
  timeZone: string;
};
