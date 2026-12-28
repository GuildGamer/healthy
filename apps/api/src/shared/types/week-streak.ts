/** What the weekly streak is worked out from. */
export type WeekStreakFacts = {
  /** Every day moved, `YYYY-MM-DD` in the member's zone, in any order. */
  activeDayKeys: readonly string[];
  recoveries: readonly { weekKey: string; usedDayKey: string }[];
};

/** The run as stored on the profile: how long, and the last week it includes. */
export type WeekRun = {
  weeks: number;
  bestWeeks: number;
  /** Monday of the last week in the run, or null when no week ever counted. */
  lastWeekKey: string | null;
};

/** The profile's run beside the days around today, enough to say where it stands. */
export type StoredWeekStreak = {
  run: WeekRun;
  todayKey: string;
  /** Active days this week and last week, in any order. Older ones are ignored. */
  recentActiveDayKeys: readonly string[];
  /** Recoveries used this month or for last week. Older ones are ignored. */
  recentRecoveries: WeekStreakFacts['recoveries'];
};

export type RecoveryOffer = {
  /** Monday of the short week. */
  weekKey: string;
  missingDays: number;
};

export type WeekStreakStatus = {
  /** Weeks in a row right now. Still counts while a recovery can save it. */
  weeks: number;
  bestWeeks: number;
  weekKey: string;
  activeDayKeys: string[];
  recoveriesLeft: number;
  /** Last week fell short and recoveries can still fill it. */
  offer: RecoveryOffer | null;
  /** Last week was filled with recoveries. */
  recovered: { weekKey: string; days: number; usedDayKey: string } | null;
  lastWeekActiveDayKeys: string[];
  /** A run ended with last week and nothing can bring it back. */
  endedLastWeek: boolean;
};
