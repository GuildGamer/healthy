import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import type { PrismaClient } from '@product/db';
import { WEEK_STREAK_TARGET_DAYS } from '../../../shared/constants/week-streak.js';
import type { WeekRun } from '../../../shared/types/week-streak.js';
import { dayKeyFor } from '../../../shared/utils/day-key.js';
import { advancedStreakDays, laterDayKey } from '../../../shared/utils/streak-days.js';
import { recoveryOfferOn, weekKeyOf, weekRunFrom } from '../../../shared/utils/week-streak.js';
import { PRISMA } from '../../shared-modules/database/prisma.tokens.js';
import {
  FriendMilestoneNotifierService,
  friendStreakMilestoneKey,
  isFriendStreakMilestone,
} from '../friend-milestones/index.js';
import type { StreakAdvance, StreakClient } from './types/streak.js';

/**
 * One streak for everything a member logs: challenge completions, contest
 * sets and practice sessions all count the day. Consistency points follow
 * the first measured workout that opens the day.
 */
@Injectable()
export class StreakService {
  private readonly logger = new Logger(StreakService.name);

  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaClient,
    @Optional()
    private readonly friendMilestones?: FriendMilestoneNotifierService,
  ) {}

  /**
   * Counts the activity's day, in the member's own zone. Safe to retry and to
   * call once per activity: only the first activity of a day moves the streak.
   * Pass the open transaction when the activity is written inside one.
   *
   * The first activity after a short week also uses the recoveries that save
   * it, which is why coming back is all a member has to do.
   */
  async recordActiveDay(
    userId: string,
    client: StreakClient = this.prisma,
    at: Date = new Date(),
  ): Promise<StreakAdvance> {
    const profile = await client.userProfile.upsert({
      where: { userId },
      create: { userId },
      update: {},
      select: {
        currentStreakDays: true,
        bestStreakDays: true,
        lastActiveDayKey: true,
        currentStreakWeeks: true,
        bestStreakWeeks: true,
        timeZone: true,
      },
    });

    const dayKey = dayKeyFor(profile.timeZone, at);
    const added = await client.userActiveDay.createMany({
      data: [{ userId, dayKey }],
      skipDuplicates: true,
    });
    if (added.count === 0) {
      return {
        currentStreakDays: profile.currentStreakDays,
        currentStreakWeeks: profile.currentStreakWeeks,
        activeDayCount: await client.userActiveDay.count({ where: { userId } }),
        weekCompleted: false,
        advanced: false,
        dayKey,
      };
    }

    const { run, activeDayKeys } = await this.settleWeek(userId, dayKey, client);
    const currentStreakDays = advancedStreakDays({
      storedStreakDays: profile.currentStreakDays,
      lastActiveDayKey: profile.lastActiveDayKey,
      todayKey: dayKey,
    });

    await client.userProfile.update({
      where: { userId },
      data: {
        currentStreakDays,
        bestStreakDays: Math.max(profile.bestStreakDays, currentStreakDays),
        lastActiveDayKey: laterDayKey(profile.lastActiveDayKey, dayKey),
        currentStreakWeeks: run.weeks,
        bestStreakWeeks: Math.max(profile.bestStreakWeeks, run.bestWeeks),
        streakWeekKey: run.lastWeekKey,
      },
    });

    const weekKey = weekKeyOf(dayKey);
    return {
      currentStreakDays,
      currentStreakWeeks: run.weeks,
      activeDayCount: activeDayKeys.length,
      weekCompleted:
        activeDayKeys.filter((day) => weekKeyOf(day) === weekKey).length ===
        WEEK_STREAK_TARGET_DAYS,
      advanced: true,
      dayKey,
    };
  }

  /** Uses or hands back recoveries now that `dayKey` counts, then rebuilds the run. */
  private async settleWeek(
    userId: string,
    dayKey: string,
    client: StreakClient,
  ): Promise<{ run: WeekRun; activeDayKeys: string[] }> {
    const [days, recoveries] = await Promise.all([
      client.userActiveDay.findMany({ where: { userId }, select: { dayKey: true } }),
      client.streakRecovery.findMany({
        where: { userId },
        orderBy: { slot: 'asc' },
        select: { id: true, weekKey: true, usedDayKey: true },
      }),
    ]);
    const activeDayKeys = days.map((day) => day.dayKey);
    const weekKey = weekKeyOf(dayKey);

    // A set done in a short week but uploaded after it was recovered: the real
    // day takes the place of a recovery, which goes back to the member.
    const activeInWeek = activeDayKeys.filter((day) => weekKeyOf(day) === weekKey).length;
    const usedInWeek = recoveries.filter((row) => row.weekKey === weekKey);
    const neededInWeek = Math.max(0, WEEK_STREAK_TARGET_DAYS - activeInWeek);
    const handedBack = usedInWeek.slice(neededInWeek);
    if (handedBack.length > 0) {
      await client.streakRecovery.deleteMany({
        where: { id: { in: handedBack.map((row) => row.id) } },
      });
    }
    const kept = recoveries.filter((row) => !handedBack.includes(row));

    const earlierDayKeys = activeDayKeys.filter((day) => day < weekKey);
    const offer = recoveryOfferOn({
      dayKey,
      run: weekRunFrom({ activeDayKeys: earlierDayKeys, recoveries: kept }),
      activeDayKeys: earlierDayKeys,
      recoveries: kept,
    });
    const used = offer
      ? Array.from({ length: offer.missingDays }, (_, slot) => ({
          userId,
          weekKey: offer.weekKey,
          slot,
          usedDayKey: dayKey,
        }))
      : [];
    if (used.length > 0) {
      await client.streakRecovery.createMany({ data: used, skipDuplicates: true });
    }

    return { run: weekRunFrom({ activeDayKeys, recoveries: [...kept, ...used] }), activeDayKeys };
  }

  /**
   * Rare streak gates only, and only when a finished week reached them.
   * Call after the activity is committed; a failed nudge never undoes it.
   */
  async announceMilestone(userId: string, advance: StreakAdvance): Promise<void> {
    const { weekCompleted, currentStreakWeeks } = advance;
    if (!this.friendMilestones || !weekCompleted) {
      return;
    }

    if (!isFriendStreakMilestone(currentStreakWeeks)) {
      return;
    }

    try {
      await this.friendMilestones.notifyAcquaintances({
        actorUserId: userId,
        milestoneKey: friendStreakMilestoneKey(currentStreakWeeks),
      });
    } catch (error) {
      this.logger.error(`Could not notify acquaintances of streak ${currentStreakWeeks}`, error);
    }
  }
}
