import { describe, expect, it } from 'vitest';
import type { WeekStreakStatus } from '../../../shared/types/week-streak.js';
import { toWeekStreakDto } from './week-streak-dto.js';

function status(overrides: Partial<WeekStreakStatus> = {}): WeekStreakStatus {
  return {
    weeks: 5,
    bestWeeks: 12,
    weekKey: '2027-01-18',
    activeDayKeys: [],
    recoveriesLeft: 2,
    offer: null,
    recovered: null,
    lastWeekActiveDayKeys: ['2027-01-12', '2027-01-15'],
    endedLastWeek: false,
    ...overrides,
  };
}

describe('toWeekStreakDto', () => {
  it('describes a recovery on offer', () => {
    const dto = toWeekStreakDto(status({ offer: { weekKey: '2027-01-11', missingDays: 1 } }));
    expect(dto.recovery).toEqual({
      state: 'offered',
      weekKey: '2027-01-11',
      activeDayKeys: ['2027-01-12', '2027-01-15'],
      days: 1,
      usedDayKey: null,
    });
  });

  it('describes a recovery that was used', () => {
    const dto = toWeekStreakDto(
      status({ recovered: { weekKey: '2027-01-11', days: 1, usedDayKey: '2027-01-18' } }),
    );
    expect(dto.recovery).toMatchObject({ state: 'used', usedDayKey: '2027-01-18' });
  });

  it('leaves recoveries out of a normal week', () => {
    expect(toWeekStreakDto(status()).recovery).toBeNull();
  });
});
