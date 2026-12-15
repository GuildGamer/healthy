export type StreakStatus = {
  currentStreakDays: number;
  streakLapsedYesterday: boolean;
};

export type StoredStreak = {
  storedStreakDays: number;
  lastActiveDayKey: string | null;
  todayKey: string;
};

/**
 * Where the run stands today:
 * - `none`: nothing has ever been counted.
 * - `safe`: today already counts.
 * - `at_risk`: the run reached yesterday and today has nothing yet.
 * - `broken`: the last active day was before yesterday.
 */
export type StreakState = 'none' | 'safe' | 'at_risk' | 'broken';
