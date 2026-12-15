import { describe, expect, it } from 'vitest';
import {
  composeReminderCopy,
  pickCopyVersion,
} from './compose-reminder-copy.js';
import type { ReminderContext } from './types.js';

function context(overrides: Partial<ReminderContext> = {}): ReminderContext {
  return {
    userId: 'u1',
    dayKey: '2026-08-29',
    localMinute: 8 * 60,
    nudgeKind: 'habit_slot',
    firstName: 'Ada',
    streakDays: 0,
    streakAtRisk: false,
    openCount: 1,
    doneCount: 0,
    missedYesterday: false,
    firstWeek: false,
    lead: {
      challengeId: 'c1',
      slug: 'twenty-push-ups',
      title: 'Do 5 push-ups',
      deviceMetric: 'pushups',
      completionKind: 'check_in',
      targetCount: 5,
      measuredCount: null,
      status: 'pending',
    },
    benefitBody: null,
    rivalry: null,
    ...overrides,
  };
}

describe('composeReminderCopy', () => {
  it('composes morning nothing-done copy with a starter step', () => {
    const composed = composeReminderCopy(context());
    expect(composed.situation).toBe('morning_nothing_done');
    expect(composed.templateKey).toBe('cadence.morning_nothing_done');
    expect(composed.body).toMatch(/5 push-ups/);
    expect(['v1a', 'v1b']).toContain(composed.copyVersion);
  });

  it('never puts the name in variant b titles', () => {
    // Find a userId that hashes to v1b for this situation
    let userId = 'u-name-test';
    for (let index = 0; index < 50; index += 1) {
      const candidate = `u${index}`;
      if (
        pickCopyVersion(candidate, '2026-08-29', 'morning_nothing_done') ===
        'v1b'
      ) {
        userId = candidate;
        break;
      }
    }

    const composed = composeReminderCopy(
      context({ userId, firstName: 'Ada' }),
    );
    expect(composed.copyVersion).toBe('v1b');
    expect(composed.title).not.toMatch(/Ada/);
  });

  it('puts the name in variant a titles when available', () => {
    let userId = 'u-name-a';
    for (let index = 0; index < 50; index += 1) {
      const candidate = `ua${index}`;
      if (
        pickCopyVersion(candidate, '2026-08-29', 'morning_nothing_done') ===
        'v1a'
      ) {
        userId = candidate;
        break;
      }
    }

    const composed = composeReminderCopy(
      context({ userId, firstName: 'Ada' }),
    );
    expect(composed.copyVersion).toBe('v1a');
    expect(composed.title).toMatch(/Ada/);
  });

  it('names the gym selfie on a clock reminder', () => {
    const composed = composeReminderCopy(
      context({
        nudgeKind: 'clock_reminder',
        lead: {
          challengeId: 'c-gym',
          slug: 'gym-session',
          title: 'Complete a gym session',
          deviceMetric: null,
          completionKind: 'evidence_photo',
          targetCount: null,
          measuredCount: null,
          status: 'pending',
        },
      }),
    );
    expect(composed.templateKey).toMatch(/^cadence\.clock_reminder\./);
    expect(composed.title).toMatch(/Gym selfie/i);
    expect(composed.body).toMatch(/gym session/i);
    expect(composed.body).toMatch(/selfie/i);
  });

  it('covers awaiting evidence without guilt', () => {
    const composed = composeReminderCopy(
      context({
        nudgeKind: 'in_progress_nudge',
        lead: {
          challengeId: 'c1',
          slug: 'gym-session',
          title: 'Gym',
          deviceMetric: null,
          completionKind: 'evidence_photo',
          targetCount: null,
          measuredCount: null,
          status: 'awaiting_evidence',
        },
      }),
    );
    expect(composed.situation).toBe('awaiting_evidence');
    expect(composed.body).toMatch(/photo/i);
    expect(composed.body.toLowerCase()).not.toMatch(/missed/);
  });

  it('covers partial and empty in-progress', () => {
    const partial = composeReminderCopy(
      context({
        nudgeKind: 'in_progress_nudge',
        lead: {
          challengeId: 'c1',
          slug: 'twenty-push-ups',
          title: 'Do 20 push-ups',
          deviceMetric: 'pushups',
          completionKind: 'check_in',
          targetCount: 20,
          measuredCount: 12,
          status: 'in_progress',
        },
      }),
    );
    expect(partial.situation).toBe('in_progress_partial');
    expect(partial.body).toMatch(/8 more/);

    const none = composeReminderCopy(
      context({
        nudgeKind: 'in_progress_nudge',
        lead: {
          challengeId: 'c1',
          slug: 'twenty-push-ups',
          title: 'Do 20 push-ups',
          deviceMetric: 'pushups',
          completionKind: 'check_in',
          targetCount: 20,
          measuredCount: 0,
          status: 'in_progress',
        },
      }),
    );
    expect(none.situation).toBe('in_progress_none');
    expect(none.title).toMatch(/left off/i);
  });

  it('covers missed yesterday and first week', () => {
    expect(
      composeReminderCopy(context({ missedYesterday: true })).situation,
    ).toBe('missed_yesterday');
    expect(composeReminderCopy(context({ firstWeek: true })).situation).toBe(
      'first_week',
    );
    expect(
      composeReminderCopy(context({ missedYesterday: true })).body.toLowerCase(),
    ).not.toMatch(/missed yesterday/);
  });

  it('covers midday, evening streak, and evening open', () => {
    expect(
      composeReminderCopy(
        context({ localMinute: 14 * 60, doneCount: 2, openCount: 1 }),
      ).situation,
    ).toBe('midday_almost_done');

    const streak = composeReminderCopy(
      context({ localMinute: 18 * 60, streakDays: 12, streakAtRisk: true }),
    );
    expect(streak.situation).toBe('evening_streak');
    expect(streak.title).toMatch(/12 days/);

    expect(
      composeReminderCopy(
        context({ localMinute: 19 * 60, streakDays: 0 }),
      ).situation,
    ).toBe('evening_open');
  });

  it('says the run ends tonight, with the starter step and no tip line', () => {
    const benefit = 'Muscle-strengthening work helps every day.';
    for (let index = 0; index < 20; index += 1) {
      const composed = composeReminderCopy(
        context({
          userId: `at-risk-${index}`,
          localMinute: 19 * 60,
          streakDays: 12,
          streakAtRisk: true,
          benefitBody: benefit,
        }),
      );

      expect(composed.situation).toBe('streak_at_risk');
      expect(composed.templateKey).toBe('cadence.streak_at_risk');
      expect(composed.title).toMatch(/^Your 12-day streak ends tonight/);
      expect(composed.body).toBe('5 push-ups is all it takes.');
    }
  });

  it('never appends a benefit tip line', () => {
    const benefit =
      'Muscle-strengthening on two or more days a week is part of what adults need for health.';

    for (let index = 0; index < 20; index += 1) {
      const composed = composeReminderCopy(
        context({
          userId: `benefit-user-${index}`,
          dayKey: '2026-08-29',
          benefitBody: benefit,
        }),
      );
      expect(composed.templateKey).toBe('cadence.morning_nothing_done');
      expect(composed.body).not.toContain('Muscle-strengthening');
    }
  });

  it('composes group copy without a greeting or tip, and points at the board', () => {
    const composed = composeReminderCopy(
      context({
        benefitBody: 'Muscle-strengthening work helps every day.',
        rivalry: {
          matchId: 'm1',
          situation: 'group_defend',
          contestTitle: 'Push-up Sunday',
          scoringMode: 'cumulative_total',
          metric: 'pushups',
          rivalName: 'Tunde',
          rivalScore: 17,
          yourScore: 20,
          timeLeft: '1 day left',
        },
      }),
    );

    expect(composed).toMatchObject({
      title: "Tunde's 3 behind you",
      body: 'One set keeps it that way. 1 day left.',
      situation: 'group_defend',
      templateKey: 'cadence.group_defend',
      matchId: 'm1',
    });
  });

  it('leaves solo copy without a match id', () => {
    expect(composeReminderCopy(context()).matchId).toBeNull();
  });

  it('keeps every situation free of em dashes and doubled words', () => {
    const samples: ReminderContext[] = [
      context({ firstWeek: true }),
      context({ missedYesterday: true }),
      context(),
      context({ localMinute: 14 * 60, doneCount: 1, openCount: 1 }),
      context({ localMinute: 14 * 60, doneCount: 1, openCount: 2 }),
      context({ localMinute: 18 * 60, streakDays: 3, streakAtRisk: true }),
      context({ localMinute: 19 * 60, streakDays: 3, streakAtRisk: true }),
      context({ localMinute: 19 * 60, streakDays: 0 }),
      context({
        nudgeKind: 'clock_reminder',
        lead: {
          challengeId: 'c-gym',
          slug: 'gym-session',
          title: 'Complete a gym session',
          deviceMetric: null,
          completionKind: 'evidence_photo',
          targetCount: null,
          measuredCount: null,
          status: 'pending',
        },
      }),
      context({
        nudgeKind: 'in_progress_nudge',
        lead: {
          challengeId: 'c1',
          slug: 'log-water',
          title: 'Drink water',
          deviceMetric: null,
          completionKind: 'check_in',
          targetCount: null,
          measuredCount: null,
          status: 'in_progress',
        },
      }),
      context({
        nudgeKind: 'in_progress_nudge',
        lead: {
          challengeId: 'c1',
          slug: 'twenty-push-ups',
          title: 'Do 20 push-ups',
          deviceMetric: 'pushups',
          completionKind: 'check_in',
          targetCount: 20,
          measuredCount: 12,
          status: 'in_progress',
        },
      }),
      context({
        nudgeKind: 'in_progress_nudge',
        lead: {
          challengeId: 'c1',
          slug: 'gym-session',
          title: 'Gym',
          deviceMetric: null,
          completionKind: 'evidence_photo',
          targetCount: null,
          measuredCount: null,
          status: 'awaiting_evidence',
        },
      }),
      context({
        lead: {
          challengeId: 'c1',
          slug: 'drink-water',
          title: 'Drink water',
          deviceMetric: null,
          completionKind: 'water',
          targetCount: null,
          measuredCount: null,
          status: 'pending',
        },
        firstWeek: true,
      }),
    ];

    for (const sample of samples) {
      const composed = composeReminderCopy(sample);
      expect(composed.title).not.toContain('—');
      expect(composed.body).not.toContain('—');
      expect(hasConsecutiveDuplicateWord(`${composed.title} ${composed.body}`)).toBe(
        false,
      );
    }
  });
});

function hasConsecutiveDuplicateWord(text: string): boolean {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 0);

  for (let index = 1; index < words.length; index += 1) {
    if (words[index] === words[index - 1]) {
      return true;
    }
  }

  return false;
}
