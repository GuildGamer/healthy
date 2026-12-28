export type BadgeAwardSourceKind =
  | 'practice_set'
  | 'challenge_set'
  | 'match_attempt'
  | 'match_settled'
  | 'streak'
  | 'deck_day';

export type HeldBadge = {
  badgeId: string;
  level: number;
  count: number;
};

export type HeldById = ReadonlyMap<string, HeldBadge>;

/** One badge the rules decided to grant from this fact. */
export type AwardIntent = {
  badgeId: string;
  persistLevel: number;
  /** Every newly crossed ladder level, lowest first. Non-ladders: `[0]`. */
  eventLevels: readonly number[];
  announceLevel: number;
  incrementCount: boolean;
};

export type AwardSource = {
  sourceKind: BadgeAwardSourceKind;
  sourceId: string;
  proofClipId: string | null;
};

export type CameraSetFact = {
  kind: 'camera_set';
  sourceKind: 'practice_set' | 'challenge_set' | 'match_attempt';
  sourceId: string;
  metric: string;
  source: string;
  count: number;
  durationSeconds: number;
  distanceMeters: number;
  occurredAt: Date;
  proofClipId: string | null;
};

export type MatchAttemptFact = {
  kind: 'match_attempt';
  sourceId: string;
  matchId: string;
  occurredAt: Date;
  proofClipId: string | null;
};

export type MatchSettledFact = {
  kind: 'match_settled';
  matchId: string;
};

export type StreakFact = {
  kind: 'streak';
  sourceId: string;
  currentStreakDays: number;
  currentStreakWeeks: number;
  /** Every day ever moved, breaks allowed. */
  activeDayCount: number;
  occurredAt: Date;
};

export type DeckDayFact = {
  kind: 'deck_day';
  sourceId: string;
  dayKey: string;
};

export type BadgeFact =
  | CameraSetFact
  | MatchAttemptFact
  | MatchSettledFact
  | StreakFact
  | DeckDayFact;

export type LimitedMonthTally = {
  month: string;
  setCount: number;
  playDayCount: number;
  consecutiveSetDays: number;
  burpees: number;
  sitUps: number;
  plankSeconds: number;
  walkMeters: number;
  pushupsOnDay: number;
  setDaysInMonth: number;
  daysInMonth: number;
  contestsFinished: number;
};

export type CameraSetHistory = {
  held: HeldById;
  timeZone: string;
  /** Counted sets before 6:00 in the member's zone, this one included. */
  earlySetCount: number;
  /** Counted sets from 22:00 in the member's zone, this one included. */
  lateSetCount: number;
  previousBestByMetric: ReadonlyMap<string, number>;
  personalBestMetricsToday: ReadonlySet<string>;
  /** Days, this one included, on which any personal best fell. */
  personalBestDayCount: number;
  month: LimitedMonthTally;
};

export type MatchSettledHistory = {
  held: HeldById;
  viewerUserId: string;
  hostUserId: string;
  acceptedCount: number;
  winnerUserId: string | null;
  honorKinds: readonly string[];
  /** Scored on every day of a contest that lasted a week or more. */
  playedEveryDay: boolean;
  giantSlayer: boolean;
  lastMinute: boolean;
  runItBack: boolean;
  month: LimitedMonthTally;
};

export type StreakHistory = {
  held: HeldById;
  currentStreakDays: number;
  currentStreakWeeks: number;
  activeDayCount: number;
  month: string;
};

export type DeckDayHistory = {
  held: HeldById;
  consecutiveClearedDays: number;
};
