import { metricPeriodFacts, periodReportFacts } from './period-totals';

const weekReport = {
  period: 'week' as const,
  periodLabel: 'Oct 19–22',
  activeDays: 6,
  highlight: { metric: 'pushups' as const, count: 240, unit: 'push-ups' },
  metrics: [
    { metric: 'pushups' as const, count: 240, unit: 'push-ups' },
    { metric: 'walk' as const, count: 45, unit: 'minutes' },
  ],
  startDayKey: '2026-10-19',
  endDayKey: '2026-10-22',
};

describe('periodReportFacts', () => {
  it('lists every measured workout from the report metrics', () => {
    expect(periodReportFacts(weekReport)).toEqual([
      { label: 'Push-ups', value: '240' },
      { label: 'Walking', value: '45' },
    ]);
  });

  it('falls back to highlight when metrics is empty', () => {
    expect(
      periodReportFacts({
        ...weekReport,
        metrics: [],
      }),
    ).toEqual([{ label: 'Push-ups', value: '240' }]);
  });
});

describe('metricPeriodFacts', () => {
  it('shows an em dash when there is no best day', () => {
    expect(
      metricPeriodFacts({
        metric: 'pushups',
        period: 'week',
        periodLabel: 'This week',
        count: 0,
        unit: 'push-ups',
        activeDays: 0,
        windowDays: 4,
        bestDay: null,
        avgPerDay: 0,
        startDayKey: '2026-10-19',
        endDayKey: '2026-10-22',
      }),
    ).toEqual([
      { label: 'Best day', value: '—' },
      { label: 'Days on', value: '0' },
      { label: 'Avg / day', value: '0' },
    ]);
  });
});
