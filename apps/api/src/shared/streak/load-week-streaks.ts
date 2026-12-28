import type { PrismaClient } from '@product/db';
import type { WeekStreakStatus } from '../types/week-streak.js';
import { dayKeyFor } from '../utils/day-key.js';
import { previousWeekKey, weekKeyOf, weekStreakStatus } from '../utils/week-streak.js';

/** Profile columns the weekly streak is read from. */
export const WEEK_STREAK_PROFILE_SELECT = {
  timeZone: true,
  currentStreakWeeks: true,
  bestStreakWeeks: true,
  streakWeekKey: true,
} as const;

export type WeekStreakProfile = {
  userId: string;
  timeZone: string;
  currentStreakWeeks: number;
  bestStreakWeeks: number;
  streakWeekKey: string | null;
};

export type WeekStreakToday = WeekStreakStatus & { todayKey: string };

type WeekStreakReader = Pick<PrismaClient, 'userActiveDay' | 'streakRecovery'>;

/** Where each member's weekly streak stands today, in their own zone. */
export async function loadWeekStreaks(
  prisma: WeekStreakReader,
  profiles: readonly WeekStreakProfile[],
  now: Date = new Date(),
): Promise<Map<string, WeekStreakToday>> {
  if (profiles.length === 0) {
    return new Map();
  }

  const userIds = profiles.map((profile) => profile.userId);
  const todayKeys = profiles.map((profile) => dayKeyFor(profile.timeZone, now));
  const earliestToday = todayKeys.reduce((left, right) => (left < right ? left : right));
  const earliestLastWeek = previousWeekKey(weekKeyOf(earliestToday));
  const earliestMonth = `${earliestToday.slice(0, 7)}-01`;

  const [days, recoveries] = await Promise.all([
    prisma.userActiveDay.findMany({
      where: { userId: { in: userIds }, dayKey: { gte: earliestLastWeek } },
      select: { userId: true, dayKey: true },
    }),
    prisma.streakRecovery.findMany({
      where: {
        userId: { in: userIds },
        OR: [{ usedDayKey: { gte: earliestMonth } }, { weekKey: { gte: earliestLastWeek } }],
      },
      select: { userId: true, weekKey: true, usedDayKey: true },
    }),
  ]);

  return new Map(
    profiles.map((profile, index) => {
      const todayKey = todayKeys[index] ?? dayKeyFor(profile.timeZone, now);
      const status = weekStreakStatus({
        run: {
          weeks: profile.currentStreakWeeks,
          bestWeeks: profile.bestStreakWeeks,
          lastWeekKey: profile.streakWeekKey,
        },
        todayKey,
        recentActiveDayKeys: days
          .filter((day) => day.userId === profile.userId)
          .map((day) => day.dayKey),
        recentRecoveries: recoveries.filter((row) => row.userId === profile.userId),
      });
      return [profile.userId, { ...status, todayKey }];
    }),
  );
}
