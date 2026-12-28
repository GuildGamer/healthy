import type { MeOutput } from '@product/client';
import { ordinal } from '@/components/home/today-labels';
import type { BoardStanding } from '@/components/leaderboard';
import { formatPoints } from '@/components/points';
import type { ProgressStat } from './ProgressStats';

const NO_PLACE = '—';

function placeValue(standing: BoardStanding): string {
  if (standing.kind === 'ranked') {
    return ordinal(standing.rank);
  }

  return standing.kind === 'hidden' ? 'Hidden' : NO_PLACE;
}

/** The run with its record beside it, points, and this week's place. */
export function youStats(
  me: Pick<MeOutput, 'weekStreak' | 'pointsBalance'>,
  standing: BoardStanding,
): ProgressStat[] {
  const weeks = me.weekStreak?.weeks ?? 0;
  const best = me.weekStreak?.bestWeeks ?? 0;

  return [
    {
      value: String(weeks),
      aside: best > weeks ? `best ${best}` : null,
      label: 'week streak',
      testID: 'progress-stat-run',
    },
    { value: formatPoints(me.pointsBalance), label: 'points', testID: 'progress-stat-points' },
    { value: placeValue(standing), label: 'this week', testID: 'progress-stat-place' },
  ];
}
