import type { PrismaClient } from '@product/db';

export type StreakAdvance = {
  /**
   * Days in a row. The app counts weeks now; app builds from before that still
   * read this one.
   */
  currentStreakDays: number;
  currentStreakWeeks: number;
  /** Every day ever moved. */
  activeDayCount: number;
  /** True when this activity was the one that made the week count. */
  weekCompleted: boolean;
  /** False when the day was already counted, so nothing changed. */
  advanced: boolean;
  /** The local day the activity counted for. */
  dayKey: string;
};

/** The plain client or an open transaction. */
export type StreakClient = Pick<
  PrismaClient,
  'userProfile' | 'userActiveDay' | 'streakRecovery'
>;
