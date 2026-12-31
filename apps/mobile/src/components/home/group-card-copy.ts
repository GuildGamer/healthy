import type { MatchListItem, MatchStanding } from '@product/client';
import {
  formatBoardScore,
  isHoldMetric,
  matchBoardAction,
  matchScoreUnitFor,
} from '@/components/matches/match-metric';
import { TODAY_COPY } from './constants/today-copy';
import { WEEK_COPY } from '@/components/matches/match-copy';
import { dayProgress, homeLine } from '@/components/matches/week-round';
import { groupStakeFor, rivalFor, standingsFor } from './group-stakes';

export type GroupCardCopy = {
  headline: string;
  actionLabel: string;
};

function scoreLabel(match: MatchListItem, score: number): string {
  const formatted = formatBoardScore(match.scoringMode, match.metric, score);
  return formatted.unit ? `${formatted.value} ${formatted.unit}` : formatted.value;
}

function gapLabel(match: MatchListItem, gap: number): string {
  const amount = Math.abs(gap);
  if (match.scoringMode !== 'days_completed' && isHoldMetric(match.metric)) {
    return scoreLabel(match, amount);
  }

  const unit = matchScoreUnitFor(match.scoringMode, match.metric, amount);
  return `${amount} ${unit}`;
}

function nobodyHasScored(standings: readonly MatchStanding[]): boolean {
  return standings.every((standing) => standing.isPending || standing.score === 0);
}

function fallbackCopy(match: MatchListItem): GroupCardCopy {
  return {
    headline: match.title,
    actionLabel: matchBoardAction(match.scoringMode, match.metric).label,
  };
}

/** The race in one sentence, and the verb that answers it. */
export function groupCardCopy(match: MatchListItem, now: Date): GroupCardCopy {
  if (match.weekly) {
    const { kind } = dayProgress(match.weekly);
    return {
      headline: homeLine(match.metric, match.weekly),
      actionLabel: kind === 'toTwo' ? WEEK_COPY.getSecond : WEEK_COPY.getPoint,
    };
  }

  const standings = standingsFor(match);
  const rival = rivalFor(standings);
  if (!rival || nobodyHasScored(standings)) {
    return fallbackCopy(match);
  }

  const { standing, gap } = rival;
  const name = standing.displayName;
  const stake = groupStakeFor(match, now);

  if (stake === 'ends_today' && gap < 0) {
    return { headline: TODAY_COPY.groupEndsTonight, actionLabel: TODAY_COPY.groupLockIn };
  }

  if (gap === 0) {
    return {
      headline: TODAY_COPY.groupTied(name, scoreLabel(match, standing.score)),
      actionLabel: TODAY_COPY.groupBreakTie,
    };
  }

  if (gap > 0) {
    return behindCopy(match, name, standing.score, gap);
  }

  return {
    headline: TODAY_COPY.groupLead(name, gapLabel(match, gap)),
    actionLabel: TODAY_COPY.groupAddLead,
  };
}

function behindCopy(
  match: MatchListItem,
  name: string,
  rivalScore: number,
  gap: number,
): GroupCardCopy {
  if (match.scoringMode === 'days_completed') {
    const rival = standingsFor(match).find((standing) => standing.displayName === name);
    if (rival?.doneToday) {
      return {
        headline: TODAY_COPY.groupShowedUp(name),
        actionLabel: TODAY_COPY.groupShowUp,
      };
    }

    return {
      headline: TODAY_COPY.groupBehind(gapLabel(match, gap), name),
      actionLabel: TODAY_COPY.groupShowUp,
    };
  }

  if (match.scoringMode === 'cumulative_total') {
    return {
      headline: TODAY_COPY.groupBehind(gapLabel(match, gap), name),
      actionLabel: TODAY_COPY.groupCloseGap,
    };
  }

  const best = scoreLabel(match, rivalScore);
  const headline = isHoldMetric(match.metric)
    ? TODAY_COPY.groupHoldIs(name, best)
    : TODAY_COPY.groupBestIs(name, best);

  return { headline, actionLabel: TODAY_COPY.groupPass(name) };
}
