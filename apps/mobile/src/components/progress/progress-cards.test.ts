import type { MetricPeriodStats, PeriodReport } from '@product/client';
import { canLetter } from '@/components/challenges/activity-cards/lettering-layout';
import { metricCardContent, recapCardContent } from './progress-cards';

const stats = (extras: Partial<MetricPeriodStats> = {}): MetricPeriodStats => ({
  metric: 'pushups',
  period: 'week',
  periodLabel: 'Dec 22–28',
  count: 240,
  unit: 'push-ups',
  activeDays: 5,
  windowDays: 7,
  bestDay: { dayKey: '2026-12-24', count: 80 },
  avgPerDay: 34,
  startDayKey: '2026-12-22',
  endDayKey: '2026-12-28',
  ...extras,
});

const report = (extras: Partial<PeriodReport> = {}): PeriodReport => ({
  period: 'month',
  periodLabel: 'December',
  activeDays: 24,
  highlight: { metric: 'pushups', count: 1240, unit: 'push-ups' },
  metrics: [
    { metric: 'squats', count: 90, unit: 'squats' },
    { metric: 'pushups', count: 1240, unit: 'push-ups' },
    { metric: 'walk', count: 620, unit: 'minutes' },
  ],
  startDayKey: '2026-12-01',
  endDayKey: '2026-12-31',
  ...extras,
});

describe('metricCardContent', () => {
  it('leads with the total and backs it with the best day', () => {
    expect(metricCardContent(stats())).toMatchObject({
      moment: 'reps',
      value: '240',
      what: 'push-ups',
      headline: ['push-ups.', 'In one week.'],
      foot: 'This week. Best day 80',
      burst: ['This', 'week'],
      tags: [{ text: 'Best day 80' }],
    });
  });

  it('names the month, and shortens a big total', () => {
    const walk = stats({
      metric: 'walk',
      unit: 'minutes',
      period: 'month',
      periodLabel: 'December',
      count: 6204,
    });
    expect(metricCardContent(walk)).toMatchObject({
      moment: 'walk',
      value: '6.2k',
      what: 'minutes out',
      whatShort: 'minutes',
      headline: ['minutes out.', 'In December.'],
      foot: 'December. Best day 80',
      burst: ['Dec', '2026'],
    });
  });

  it('shows a plank as time, then as minutes past an hour', () => {
    const plank = { metric: 'plank', unit: 'seconds' } as const;
    expect(metricCardContent(stats({ ...plank, count: 620 }))).toMatchObject({
      moment: 'plank',
      value: '10:20',
      what: 'plank',
      tags: [{ text: 'Best day 1:20' }],
    });
    expect(
      metricCardContent(stats({ ...plank, count: 5900, period: 'all', periodLabel: 'All time' })),
    ).toMatchObject({
      value: '98',
      what: 'plank minutes',
      headline: ['plank minutes.', 'And counting.'],
      burst: ['All', 'time'],
    });
  });

  it('leaves out a best day that is the whole total, or missing', () => {
    expect(metricCardContent(stats({ activeDays: 1 }))).toMatchObject({
      foot: 'This week',
      tags: [],
    });
    expect(metricCardContent(stats({ bestDay: null })).tags).toEqual([]);
    expect(metricCardContent(stats({ count: 1 })).what).toBe('push-up');
  });
});

describe('recapCardContent', () => {
  it('counts the days and names the two things you did most', () => {
    expect(recapCardContent(report())).toMatchObject({
      moment: 'recap',
      value: '24',
      what: 'days active',
      headline: ['days active.', 'In December.'],
      foot: 'December. 1.2k push-ups',
      burst: ['Dec', '2026'],
      tags: [
        { text: '1.2k push-ups', kind: 'strength' },
        { text: '620 minutes', kind: 'walk' },
      ],
    });
  });

  it('puts the dates of a week in the burst, across months too', () => {
    const burst = (periodLabel: string) =>
      recapCardContent(report({ period: 'week', periodLabel })).burst;
    expect(burst('Dec 22–28')).toEqual(['Dec', '22–28']);
    expect(burst('Dec 28–Jan 3')).toEqual(['Dec 28', '–Jan 3']);
    expect(burst('Dec 28–28')).toEqual(['Dec', '28']);
    expect(burst('Dec 28–Jan 3').every(canLetter)).toBe(true);
  });

  it('wraps a year, and holds up with nothing measured', () => {
    const year = report({
      period: 'year',
      periodLabel: '2026',
      activeDays: 1,
      highlight: null,
      metrics: [],
    });
    expect(recapCardContent(year)).toMatchObject({
      what: 'day active',
      headline: ['day active.', 'In 2026.'],
      foot: '2026',
      burst: ['In', '2026'],
      tags: [],
    });
  });
});
