import { describe, expect, it } from 'vitest';
import { weekRunFrom, weekStreakStatus } from '../../../../shared/utils/week-streak.js';
import {
  LAST_CHANCE_MINUTE,
  RECOVERY_OFFER_MINUTE,
  weekStreakReminderFor,
} from './week-streak-reminder.js';

/** Five full weeks, ending with the week of 4 January. */
const FIVE_WEEKS = ['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04'].flatMap(
  (monday) => [0, 1, 2].map((offset) => `${monday.slice(0, 8)}${String(Number(monday.slice(8)) + offset).padStart(2, '0')}`),
);

function reminder(today: string, thisWeek: string[], minute = LAST_CHANCE_MINUTE) {
  const days = [...FIVE_WEEKS, ...thisWeek];
  const status = weekStreakStatus({
    run: weekRunFrom({ activeDayKeys: days, recoveries: [] }),
    todayKey: today,
    recentActiveDayKeys: days,
    recentRecoveries: [],
  });
  return weekStreakReminderFor(status, today, minute);
}

describe('weekStreakReminderFor', () => {
  it('says one more day on the last day it can still happen', () => {
    expect(reminder('2027-01-17', ['2027-01-12', '2027-01-14'])).toMatchObject({
      title: 'One more day to 6 weeks',
      destination: 'today',
    });
    expect(reminder('2027-01-16', ['2027-01-12', '2027-01-14'])).toBeNull();
  });

  it('says two more days on Saturday', () => {
    expect(reminder('2027-01-16', ['2027-01-12'])?.title).toBe('Two more days to 6 weeks');
  });

  it('never asks for the whole week at once, or once today counts', () => {
    expect(reminder('2027-01-15', [])).toBeNull();
    expect(reminder('2027-01-16', ['2027-01-12', '2027-01-16'])).toBeNull();
    expect(reminder('2027-01-17', ['2027-01-12', '2027-01-14', '2027-01-16'])).toBeNull();
  });

  it('offers a recovery on Monday morning, and again on the last day', () => {
    const short = ['2027-01-12', '2027-01-15'];
    expect(reminder('2027-01-18', short, RECOVERY_OFFER_MINUTE)).toMatchObject({
      title: 'Your 5 weeks can carry on',
      destination: 'streak_recovery',
    });
    expect(reminder('2027-01-20', short, RECOVERY_OFFER_MINUTE)).toBeNull();
    expect(reminder('2027-01-24', short)?.title).toBe('Last day to keep your 5 weeks');
  });

  it('has nothing to say once a run is over', () => {
    expect(reminder('2027-01-18', [], RECOVERY_OFFER_MINUTE)).toBeNull();
    expect(reminder('2027-01-24', [])).toBeNull();
  });
});
