import type { StreakAdvance } from '../../streak/index.js';

export type MeasuredWorkAwardInput = {
  userId: string;
  sessionId: string;
  metric: string;
  source: string;
  count?: number | null;
  durationSeconds?: number | null;
  userChallengeId?: string | null;
  streak?: Pick<
    StreakAdvance,
    'advanced' | 'currentStreakDays' | 'weekCompleted' | 'dayKey'
  > | null;
};

export type PointsAwardResult = {
  pointsAwarded: number;
  pointsBalance: number;
};
