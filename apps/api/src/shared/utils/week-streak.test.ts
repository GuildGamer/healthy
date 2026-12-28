import { describe, expect, it } from 'vitest';
import {
  recoveryOfferOn,
  weekKeyOf,
  weekRunFrom,
  weekStreakRemaining,
  weekStreakStatus,
} from './week-streak.js';

/** Weeks used below start on these Mondays. */
const W1 = ['2027-01-04', '2027-01-06', '2027-01-08'];
const W2 = ['2027-01-12', '2027-01-14', '2027-01-17'];
const SHORT_W3 = ['2027-01-19', '2027-01-22'];
const MONDAY_W4 = '2027-01-25';

function used(weekKey: string, usedDayKey: string) {
  return { weekKey, usedDayKey };
}

function statusFrom(input: {
  days: string[];
  recoveries?: { weekKey: string; usedDayKey: string }[];
  today: string;
}) {
  const recoveries = input.recoveries ?? [];
  return weekStreakStatus({
    run: weekRunFrom({ activeDayKeys: input.days, recoveries }),
    todayKey: input.today,
    recentActiveDayKeys: input.days,
    recentRecoveries: recoveries,
  });
}

describe('weekKeyOf', () => {
  it.each([
    ['2027-01-04', '2027-01-04'],
    ['2027-01-10', '2027-01-04'],
    ['2027-01-01', '2026-12-28'],
  ])('puts %s in the week of %s', (day, monday) => {
    expect(weekKeyOf(day)).toBe(monday);
  });
});

describe('weekRunFrom', () => {
  it('counts weeks in a row with 3 or more days', () => {
    expect(weekRunFrom({ activeDayKeys: [...W1, ...W2], recoveries: [] })).toEqual({
      weeks: 2,
      bestWeeks: 2,
      lastWeekKey: '2027-01-11',
    });
  });

  it('counts a day once however often it was logged', () => {
    const run = weekRunFrom({
      activeDayKeys: ['2027-01-04', '2027-01-04', '2027-01-06'],
      recoveries: [],
    });
    expect(run.weeks).toBe(0);
  });

  it('keeps the run through a recovered week without adding to it', () => {
    const run = weekRunFrom({
      activeDayKeys: [...W1, ...W2, ...SHORT_W3],
      recoveries: [used('2027-01-18', MONDAY_W4)],
    });
    expect(run).toEqual({ weeks: 2, bestWeeks: 2, lastWeekKey: '2027-01-18' });
  });

  it('starts over after a short week and remembers the best run', () => {
    const run = weekRunFrom({
      activeDayKeys: [...W1, ...W2, ...SHORT_W3, '2027-01-25', '2027-01-26', '2027-01-27'],
      recoveries: [],
    });
    expect(run).toEqual({ weeks: 1, bestWeeks: 2, lastWeekKey: '2027-01-25' });
  });
});

describe('weekStreakStatus', () => {
  it('grows the moment the third day is in', () => {
    const before = statusFrom({ days: [...W1, ...W2.slice(0, 2)], today: '2027-01-14' });
    const after = statusFrom({ days: [...W1, ...W2], today: '2027-01-17' });
    expect(before.weeks).toBe(1);
    expect(after.weeks).toBe(2);
  });

  it('offers a recovery all through the week after a short one', () => {
    for (const today of [MONDAY_W4, '2027-01-31']) {
      const status = statusFrom({ days: [...W1, ...W2, ...SHORT_W3], today });
      expect(status.offer).toEqual({ weekKey: '2027-01-18', missingDays: 1 });
      expect(status.weeks).toBe(2);
      expect(status.endedLastWeek).toBe(false);
    }
  });

  it('ends the run a week later', () => {
    const status = statusFrom({ days: [...W1, ...W2, ...SHORT_W3], today: '2027-02-01' });
    expect(status).toMatchObject({ weeks: 0, bestWeeks: 2, offer: null, endedLastWeek: false });
  });

  it('cannot save a week with no days in it', () => {
    const status = statusFrom({ days: [...W1, ...W2], today: MONDAY_W4 });
    expect(status).toMatchObject({ weeks: 0, offer: null, endedLastWeek: true });
  });

  it('needs enough recoveries left this month', () => {
    const days = [...W1, ...W2, '2027-01-19'];
    expect(statusFrom({ days, today: MONDAY_W4 }).offer?.missingDays).toBe(2);
    expect(
      statusFrom({ days, recoveries: [used('2026-12-28', '2027-01-04')], today: MONDAY_W4 }).offer,
    ).toBeNull();
  });

  it('gives 2 new recoveries on the 1st and carries nothing over', () => {
    const recoveries = [used('2026-12-28', '2027-01-04'), used('2026-12-28', '2027-01-04')];
    expect(statusFrom({ days: W1, recoveries, today: '2027-01-31' }).recoveriesLeft).toBe(0);
    expect(statusFrom({ days: W1, recoveries, today: '2027-02-01' }).recoveriesLeft).toBe(2);
    expect(statusFrom({ days: W1, today: '2027-03-01' }).recoveriesLeft).toBe(2);
  });

  it('says last week was recovered, and when', () => {
    const status = statusFrom({
      days: [...W1, ...W2, ...SHORT_W3, MONDAY_W4],
      recoveries: [used('2027-01-18', MONDAY_W4)],
      today: MONDAY_W4,
    });
    expect(status).toMatchObject({
      weeks: 2,
      recoveriesLeft: 1,
      offer: null,
      recovered: { weekKey: '2027-01-18', days: 1, usedDayKey: MONDAY_W4 },
      activeDayKeys: [MONDAY_W4],
      lastWeekActiveDayKeys: SHORT_W3,
    });
  });
});

describe('recoveryOfferOn', () => {
  it('has nothing to save without a run', () => {
    expect(
      recoveryOfferOn({
        dayKey: MONDAY_W4,
        run: { weeks: 0, lastWeekKey: null },
        activeDayKeys: SHORT_W3,
        recoveries: [],
      }),
    ).toBeNull();
  });
});

describe('weekStreakRemaining', () => {
  it.each([
    ['2027-01-17', ['2027-01-12', '2027-01-14'], 1, 1],
    ['2027-01-16', ['2027-01-12'], 2, 2],
    ['2027-01-16', ['2027-01-12', '2027-01-16'], 1, 1],
    ['2027-01-13', ['2027-01-12'], 2, 5],
  ])('on %s with %j needs %i in %i days', (today, activeDayKeys, neededDays, daysLeft) => {
    expect(weekStreakRemaining({ activeDayKeys, weekKey: '2027-01-11' }, today)).toEqual({
      neededDays,
      daysLeft,
    });
  });
});
