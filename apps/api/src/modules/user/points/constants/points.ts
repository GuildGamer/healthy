export const CONSISTENCY_SHOW_UP_POINTS = 25;
export const CONSISTENCY_POINTS_PER_STREAK_DAY = 5;
export const CONSISTENCY_STREAK_BONUS_CAP = 40;
export const CONSISTENCY_WEEK_COMPLETE_POINTS = 30;

export function workAwardKey(userId: string, sessionId: string): string {
  return `activity_set:${userId}:${sessionId}`;
}

export function workTopUpKey(userId: string, sessionId: string, amount: number): string {
  return `activity_set_topup:${userId}:${sessionId}:${amount}`;
}

export function workTopUpKeyPrefix(userId: string, sessionId: string): string {
  return `activity_set_topup:${userId}:${sessionId}:`;
}

export function consistencyAwardKey(userId: string, dayKey: string): string {
  return `activity_day:${userId}:${dayKey}`;
}

export function consistencyPointsFor(input: {
  currentStreakDays: number;
  weekCompleted: boolean;
}): number {
  const streakBonus = Math.min(
    CONSISTENCY_POINTS_PER_STREAK_DAY * Math.max(input.currentStreakDays, 0),
    CONSISTENCY_STREAK_BONUS_CAP,
  );
  const weekBonus = input.weekCompleted ? CONSISTENCY_WEEK_COMPLETE_POINTS : 0;
  return CONSISTENCY_SHOW_UP_POINTS + streakBonus + weekBonus;
}
