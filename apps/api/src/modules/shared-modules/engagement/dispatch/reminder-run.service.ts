import { Injectable } from '@nestjs/common';
import type { DispatchSummaryDto } from '../dto/dispatch-summary.dto.js';
import { ReminderDispatcherService } from './reminder-dispatcher.service.js';
import { StreakAndQuietDispatcherService } from './streak-and-quiet-dispatcher.service.js';

/**
 * One pass over everything that may be due, most specific first. A generic
 * habit slot comes after the rest and stands down when one of them just went.
 */
@Injectable()
export class ReminderRunService {
  constructor(
    private readonly reminders: ReminderDispatcherService,
    private readonly streakAndQuiet: StreakAndQuietDispatcherService,
  ) {}

  async run(now: Date = new Date()): Promise<DispatchSummaryDto> {
    const streaks = await this.streakAndQuiet.dispatchWeekStreaks(now);
    // Clock reminders own the minute: a user-set challenge CTA beats the
    // generic habit-slot nudge when both are due.
    const clock = await this.reminders.dispatchDue(now);
    const quiet = await this.streakAndQuiet.dispatchQuietChallenges(now);
    const habit = await this.reminders.dispatchHabitSlots(now, clock.sentUserIds);
    const nudges = await this.reminders.dispatchInProgressNudges(now);

    return [streaks, clock, quiet, habit, nudges].reduce<DispatchSummaryDto>(
      (total, part) => ({
        dueCount: total.dueCount + part.dueCount,
        sentCount: total.sentCount + part.sentCount,
        suppressedCount: total.suppressedCount + part.suppressedCount,
      }),
      { dueCount: 0, sentCount: 0, suppressedCount: 0 },
    );
  }
}
