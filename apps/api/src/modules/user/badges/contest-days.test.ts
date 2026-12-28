import { describe, expect, it } from 'vitest';
import { contestDayKeys, playedEveryDay } from './contest-days.js';

const at = (value: string) => new Date(value);

describe('contestDayKeys', () => {
  it('asks for 7 days of a 7-day contest that starts in the afternoon', () => {
    const days = contestDayKeys(at('2027-01-04T15:00:00Z'), at('2027-01-11T15:00:00Z'), 'UTC');
    expect(days).toHaveLength(7);
    expect(days[0]).toBe('2027-01-04');
    expect(days[6]).toBe('2027-01-10');
  });

  it('reads the days in the contest zone', () => {
    const days = contestDayKeys(
      at('2027-01-03T23:00:00Z'),
      at('2027-01-10T22:59:59Z'),
      'Africa/Lagos',
    );
    expect(days[0]).toBe('2027-01-04');
    expect(days[6]).toBe('2027-01-10');
  });
});

describe('playedEveryDay', () => {
  const week = contestDayKeys(at('2027-01-04T00:00:00Z'), at('2027-01-11T00:00:00Z'), 'UTC');

  it('needs every day', () => {
    expect(playedEveryDay(week, new Set(week))).toBe(true);
    expect(playedEveryDay(week, new Set(week.slice(1)))).toBe(false);
  });

  it('does not count a contest shorter than a week', () => {
    expect(playedEveryDay(week.slice(0, 6), new Set(week))).toBe(false);
  });
});
