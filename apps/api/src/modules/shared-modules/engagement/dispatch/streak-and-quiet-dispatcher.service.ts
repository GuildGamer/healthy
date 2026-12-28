import { Inject, Injectable } from '@nestjs/common';
import type { PrismaClient } from '@product/db';
import { DISPATCH_CATCH_UP_MINUTES } from '../../../../shared/constants/reminder-defaults.js';
import {
  loadWeekStreaks,
  WEEK_STREAK_PROFILE_SELECT,
} from '../../../../shared/streak/load-week-streaks.js';
import { dayKeyFor, localMinuteOfDay } from '../../../../shared/utils/day-key.js';
import { PRISMA } from '../../database/prisma.tokens.js';
import { quietAskCopy, quietReminderCopy } from '../constants/quiet-challenge-copy.js';
import type { DispatchSummaryDto } from '../dto/dispatch-summary.dto.js';
import { QuietChallengesService, type QuietChallenge } from '../policy/quiet-challenges.service.js';
import {
  LAST_CHANCE_MINUTE,
  RECOVERY_OFFER_MINUTE,
  weekStreakReminderFor,
} from '../policy/week-streak-reminder.js';
import { CadencePushService, type CadencePush } from './cadence-push.service.js';

/** Late afternoon: still time for one, and clear of the 14:00 and 19:00 reminders. */
const QUIET_MINUTE = 17 * 60;

/** At most one push about a quiet activity a week, however many there are. */
const QUIET_GAP_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The weekly streak's own reminders, and the slow ones for activities left alone. */
@Injectable()
export class StreakAndQuietDispatcherService {
  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaClient,
    private readonly quiet: QuietChallengesService,
    private readonly pushes: CadencePushService,
  ) {}

  async dispatchWeekStreaks(now: Date = new Date()): Promise<DispatchSummaryDto> {
    const due: CadencePush[] = [];

    for (const minute of [RECOVERY_OFFER_MINUTE, LAST_CHANCE_MINUTE]) {
      const zones = await this.zonesDueAt(minute, now);
      if (zones.length === 0) {
        continue;
      }

      const profiles = await this.prisma.userProfile.findMany({
        where: { timeZone: { in: zones }, reminderEnabled: true, currentStreakWeeks: { gt: 0 } },
        select: { userId: true, ...WEEK_STREAK_PROFILE_SELECT },
      });
      for (const [userId, status] of await loadWeekStreaks(this.prisma, profiles, now)) {
        const reminder = weekStreakReminderFor(status, status.todayKey, minute);
        if (reminder) {
          due.push({
            userId,
            title: reminder.title,
            body: reminder.body,
            data: { destination: reminder.destination },
            idempotencyKey: `week_streak:${userId}:${reminder.key}`,
            templateKey: `week_streak.${reminder.key.split(':')[1]}`,
          });
        }
      }
    }

    return this.pushes.send('week_streak', due, now);
  }

  async dispatchQuietChallenges(now: Date = new Date()): Promise<DispatchSummaryDto> {
    const zones = await this.zonesDueAt(QUIET_MINUTE, now);
    if (zones.length === 0) {
      return { dueCount: 0, sentCount: 0, suppressedCount: 0 };
    }

    const profiles = await this.prisma.userProfile.findMany({
      where: { timeZone: { in: zones }, reminderEnabled: true },
      select: { userId: true, timeZone: true },
    });
    const zoneByUser = new Map(profiles.map((row) => [row.userId, row.timeZone]));
    const quiet = await this.quiet.quietFor([...zoneByUser.keys()], now);
    const byUser = new Map<string, QuietChallenge[]>();
    for (const row of quiet) {
      byUser.set(row.userId, [...(byUser.get(row.userId) ?? []), row]);
    }

    const chosen = new Map<string, QuietChallenge>();
    for (const rows of byUser.values()) {
      const next = nextQuietChallenge(rows, now);
      if (next) {
        const today = dayKeyFor(zoneByUser.get(next.userId) ?? 'UTC', now);
        chosen.set(`quiet:${next.userId}:${today}`, next);
      }
    }

    const result = await this.pushes.send(
      'quiet_challenge',
      [...chosen].map(([idempotencyKey, row]) => quietPush(row, idempotencyKey)),
      now,
    );

    for (const { idempotencyKey } of result.claimed) {
      const row = chosen.get(idempotencyKey);
      if (row) {
        await this.prisma.challengeEnrollment.update({
          where: { id: row.enrollmentId },
          data: row.due === 'ask' ? { quietAskedAt: now } : { quietRemindedAt: now },
        });
      }
    }

    return result;
  }

  /** Zones whose local clock has just passed `minute`, with a short catch-up. */
  private async zonesDueAt(minute: number, now: Date): Promise<string[]> {
    const zones = await this.prisma.userProfile.findMany({
      where: { reminderEnabled: true },
      select: { timeZone: true },
      distinct: ['timeZone'],
    });

    return zones
      .map((zone) => zone.timeZone)
      .filter((timeZone) => {
        const late = localMinuteOfDay(timeZone, now) - minute;
        return late >= 0 && late <= DISPATCH_CATCH_UP_MINUTES;
      });
  }
}

/** A question before a reminder, then whichever has waited longest. */
export function nextQuietChallenge(
  rows: readonly QuietChallenge[],
  now: Date,
): QuietChallenge | null {
  const lastPing = Math.max(0, ...rows.map((row) => row.lastPingAt?.getTime() ?? 0));
  if (Math.round((now.getTime() - lastPing) / DAY_MS) < QUIET_GAP_DAYS) {
    return null;
  }

  const due = rows.filter((row) => row.due !== null);
  return (
    [...due].sort((left, right) => {
      if (left.due !== right.due) {
        return left.due === 'ask' ? -1 : 1;
      }

      return (left.lastPingAt?.getTime() ?? 0) - (right.lastPingAt?.getTime() ?? 0);
    })[0] ?? null
  );
}

function quietPush(row: QuietChallenge, idempotencyKey: string): CadencePush {
  const isQuestion = row.due === 'ask';
  const copy = isQuestion ? quietAskCopy(row, row.idleWeeks) : quietReminderCopy(row);

  return {
    userId: row.userId,
    ...copy,
    data: isQuestion
      ? {
          destination: 'quiet_challenge',
          challengeId: row.challengeId,
          weeks: String(row.idleWeeks),
        }
      : { destination: 'challenge', challengeId: row.challengeId },
    idempotencyKey,
    templateKey: isQuestion ? 'quiet_challenge.ask' : 'quiet_challenge.remind',
    leadChallengeId: row.challengeId,
  };
}
