import type { DeviceMetric, MetricPeriodStats, PeriodReport } from '@product/client';
import {
  ACTIVITY_CARD_COPY,
  type ActivityCardContent,
  type ActivityCardMoment,
  type ActivityCardTag,
  holdTime,
  unitFor,
} from '@/components/challenges/activity-cards';
import { DECK_KIND_BY_METRIC } from '@/components/deck';
import { compactCount } from '@/lib/compact-count';
import { PROGRESS_CARD_COPY } from './constants/progress-copy';

type Total = { metric: DeviceMetric; count: number; unit: string };

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

/** What a card says about a number of reps, minutes or seconds held. */
function said({ metric, count, unit }: Total): { value: string; what: string } {
  if (metric === 'plank') {
    // Past an hour, "98:20" would read as hours and minutes.
    return count < SECONDS_PER_HOUR
      ? { value: holdTime(count), what: ACTIVITY_CARD_COPY.plank }
      : {
          value: compactCount(Math.floor(count / SECONDS_PER_MINUTE)),
          what: PROGRESS_CARD_COPY.plankMinutes,
        };
  }
  const value = compactCount(count);
  return { value, what: unitFor(value, unit) };
}

function tagFor(total: Total): ActivityCardTag {
  const { value, what } = said(total);
  const kind = DECK_KIND_BY_METRIC[total.metric];
  return { text: ACTIVITY_CARD_COPY.spoken(value, what), ...(kind ? { kind } : {}) };
}

/** "Dec 22–28" on two lines, and "Dec 29–Jan 4" too. */
function weekBurst(label: string): readonly [string, string] {
  const [start = label, end = ''] = label.split('–');
  const [month = start, day = ''] = start.split(' ');
  if (/^\d+$/u.test(end)) {
    return end === day ? [month, day] : [month, `${day}–${end}`];
  }
  return end ? [start, `–${end}`] : [month, day];
}

function monthBurst(month: string, endDayKey: string): readonly [string, string] {
  return [month.slice(0, 3), endDayKey.slice(0, 4)];
}

/** One activity over a week, a month or all of it: the total, and its best day. */
export function metricCardContent(stats: MetricPeriodStats): ActivityCardContent {
  const { period, periodLabel, metric, unit, bestDay, activeDays, endDayKey } = stats;
  const { value, what } = said(stats);
  const isWalk = metric === 'walk';
  const moment: ActivityCardMoment = isWalk ? 'walk' : metric === 'plank' ? 'plank' : 'reps';
  // With one day in it, the best day is the whole total again.
  const best =
    bestDay && activeDays > 1
      ? PROGRESS_CARD_COPY.bestDay(said({ metric, unit, count: bestDay.count }).value)
      : null;
  const name = period === 'week' ? PROGRESS_CARD_COPY.thisWeek : periodLabel;

  return {
    moment,
    value,
    what: isWalk ? PROGRESS_CARD_COPY.out(what) : what,
    whatShort: what,
    isWord: false,
    oldBest: null,
    headline: [
      ACTIVITY_CARD_COPY.sentence(isWalk ? PROGRESS_CARD_COPY.out(what) : what),
      period === 'week'
        ? PROGRESS_CARD_COPY.inOneWeek
        : period === 'month'
          ? PROGRESS_CARD_COPY.inPeriod(periodLabel)
          : PROGRESS_CARD_COPY.andCounting,
    ],
    foot: best ? `${ACTIVITY_CARD_COPY.sentence(name)} ${best}` : name,
    burst:
      period === 'week'
        ? PROGRESS_CARD_COPY.thisWeekBurst
        : period === 'month'
          ? monthBurst(periodLabel, endDayKey)
          : PROGRESS_CARD_COPY.allTimeBurst,
    tags: best ? [{ text: best }] : [],
  };
}

/** A week, a month or a year: the days you showed up, and what you did most. */
export function recapCardContent(report: PeriodReport): ActivityCardContent {
  const { period, periodLabel, activeDays, highlight, metrics, endDayKey } = report;
  const what = activeDays === 1 ? PROGRESS_CARD_COPY.dayActive : PROGRESS_CARD_COPY.daysActive;
  const [runnerUp] = metrics
    .filter((row) => row.metric !== highlight?.metric)
    .sort((a, b) => b.count - a.count);
  const tags = [highlight, runnerUp].flatMap((row) => (row ? [tagFor(row)] : []));

  return {
    moment: 'recap',
    value: String(activeDays),
    what,
    whatShort: what,
    isWord: false,
    oldBest: null,
    headline: [
      ACTIVITY_CARD_COPY.sentence(what),
      period === 'week' ? PROGRESS_CARD_COPY.inOneWeek : PROGRESS_CARD_COPY.inPeriod(periodLabel),
    ],
    foot: tags[0] ? `${ACTIVITY_CARD_COPY.sentence(periodLabel)} ${tags[0].text}` : periodLabel,
    burst:
      period === 'week'
        ? weekBurst(periodLabel)
        : period === 'month'
          ? monthBurst(periodLabel, endDayKey)
          : [PROGRESS_CARD_COPY.yearBurst, periodLabel],
    tags,
  };
}
