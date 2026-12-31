import { compactCount } from '@/lib/compact-count';
import type { MatchMetric, MetricPeriodStats, PeriodReport } from '@product/client';
import { MATCH_METRIC_LABEL } from '@/components/matches/match-metric';
import type { ProgressFact } from './ProgressFactRow';

function isMatchMetric(metric: string): metric is MatchMetric {
  return metric in MATCH_METRIC_LABEL;
}

/** The number as a screen shows it; cards have their own, shorter one. */
export function formatCount(count: number): string {
  if (count >= 10_000) {
    return compactCount(count);
  }
  return count.toLocaleString('en-US');
}

function highlightLine(report: PeriodReport): string | null {
  if (!report.highlight) {
    return null;
  }
  return `${formatCount(report.highlight.count)} ${report.highlight.unit}`;
}

/** Every measured workout under the days-active hero, in API report order. */
export function periodReportFacts(report: PeriodReport): ProgressFact[] {
  const rows =
    report.metrics.length > 0 ? report.metrics : report.highlight ? [report.highlight] : [];

  return rows.map((row) => ({
    label: isMatchMetric(row.metric) ? MATCH_METRIC_LABEL[row.metric] : row.metric,
    value: formatCount(row.count),
  }));
}

export function periodReportShareText(report: PeriodReport): string {
  const highlight = highlightLine(report);
  const days = report.activeDays === 1 ? '1 day active' : `${report.activeDays} days active`;
  return highlight
    ? `I had ${days} on Beatset (${report.periodLabel}). ${highlight}.`
    : `I had ${days} on Beatset (${report.periodLabel}).`;
}

export function metricPeriodFacts(stats: MetricPeriodStats): ProgressFact[] {
  return [
    {
      label: 'Best day',
      value: stats.bestDay ? formatCount(stats.bestDay.count) : '—',
    },
    {
      label: 'Days on',
      value: String(stats.activeDays),
    },
    {
      label: 'Avg / day',
      value: formatCount(stats.avgPerDay),
    },
  ];
}

export function metricPeriodShareText(stats: MetricPeriodStats): string {
  const label = isMatchMetric(stats.metric) ? MATCH_METRIC_LABEL[stats.metric] : stats.metric;
  return `I did ${compactCount(stats.count)} ${stats.unit} on Beatset (${stats.periodLabel}). ${label}.`;
}
