export type StickerAwardSourceKind =
  | 'practice_set'
  | 'challenge_set'
  | 'match_attempt'
  | 'match_settled'
  | 'streak'
  | 'deck_day';

export type HeldSticker = {
  stickerId: string;
  level: number;
  count: number;
};

export type HeldById = ReadonlyMap<string, HeldSticker>;

/** One sticker the rules decided to grant from this fact. */
export type AwardIntent = {
  stickerId: string;
  persistLevel: number;
  /** Every newly crossed ladder level, lowest first. Non-ladders: `[0]`. */
  eventLevels: readonly number[];
  announceLevel: number;
  incrementCount: boolean;
};

export type AwardSource = {
  sourceKind: StickerAwardSourceKind;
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
  occurredAt: Date;
};

export type DeckDayFact = {
  kind: 'deck_day';
  sourceId: string;
  dayKey: string;
};

export type StickerFact =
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
  isFirstCameraSet: boolean;
  previousBestByMetric: ReadonlyMap<string, number>;
  personalBestMetricsToday: ReadonlySet<string>;
  month: LimitedMonthTally;
};

export type MatchAttemptHistory = {
  held: HeldById;
  passedSomeone: boolean;
  isFirstScore: boolean;
};

export type MatchSettledHistory = {
  held: HeldById;
  viewerUserId: string;
  hostUserId: string;
  acceptedCount: number;
  viewerAccepted: boolean;
  winnerUserId: string | null;
  honorKinds: readonly string[];
  giantSlayer: boolean;
  lastMinute: boolean;
  runItBack: boolean;
  month: LimitedMonthTally;
};

export type StreakHistory = {
  held: HeldById;
  currentStreakDays: number;
  month: string;
};

export type DeckDayHistory = {
  held: HeldById;
  consecutiveClearedDays: number;
};
