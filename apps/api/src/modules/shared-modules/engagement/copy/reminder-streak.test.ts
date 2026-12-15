import { describe, expect, it } from 'vitest';
import { reminderStreakFor } from './reminder-streak.js';

const todayKey = '2026-10-30';

describe('reminderStreakFor', () => {
  it('puts a run that reached yesterday at risk', () => {
    expect(
      reminderStreakFor({ storedStreakDays: 12, lastActiveDayKey: '2026-10-29', todayKey }),
    ).toEqual({ streakDays: 12, streakAtRisk: true, wasActiveYesterday: true });
  });

  it('keeps a run safe once today counts, and knows yesterday counted too', () => {
    expect(
      reminderStreakFor({ storedStreakDays: 5, lastActiveDayKey: todayKey, todayKey }),
    ).toEqual({ streakDays: 5, streakAtRisk: false, wasActiveYesterday: true });
  });

  it('treats a run restarted today as missing yesterday', () => {
    expect(
      reminderStreakFor({ storedStreakDays: 1, lastActiveDayKey: todayKey, todayKey }),
    ).toEqual({ streakDays: 1, streakAtRisk: false, wasActiveYesterday: false });
  });

  it('reads a broken run as zero rather than the stale stored count', () => {
    expect(
      reminderStreakFor({ storedStreakDays: 12, lastActiveDayKey: '2026-10-25', todayKey }),
    ).toEqual({ streakDays: 0, streakAtRisk: false, wasActiveYesterday: false });
  });

  it('has nothing to say before anything counted', () => {
    expect(
      reminderStreakFor({ storedStreakDays: 0, lastActiveDayKey: null, todayKey }),
    ).toEqual({ streakDays: 0, streakAtRisk: false, wasActiveYesterday: false });
  });
});
