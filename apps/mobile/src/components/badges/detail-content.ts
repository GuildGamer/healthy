import type { BadgeLevels, BadgeRarity, MatchMetric, BadgesDetailOutput } from '@product/contract';
import { formatRarityPercent } from './announcement-content';
import { BOOK_COPY } from './constants/book-copy';
import { formatDuration, formatKm } from './badge-format';
import type { BadgeLevel } from './types';

const LEVEL_NAME = ['', BOOK_COPY.bronze, BOOK_COPY.silver, BOOK_COPY.gold] as const;
const CLOSE_RATIO = 0.5;
/** One-off contest badges, before they are first won. */
const UNWON_COPY: Record<string, { headline: string; support: string }> = {
  champion: { headline: BOOK_COPY.winContest, support: BOOK_COPY.winContestHow },
  iron_week: { headline: BOOK_COPY.playEveryDay, support: BOOK_COPY.playEveryDayHow },
};

export type DetailContent = {
  name: string;
  /** Small name above a motivation headline. Empty keeps its height. */
  showName: boolean;
  headline: string;
  support: string;
  pill: string | null;
  /** best / next threshold, 0 to 1. Null when there is no next metal. */
  ratio: number | null;
  earned: boolean;
  nextOpen: boolean;
  gone: boolean;
  canPin: boolean;
  level: BadgeLevel;
  count: number;
  remaining: number | null;
  nextMetal: string | null;
  contestMetric?: MatchMetric;
};

export function detailContent(detail: BadgesDetailOutput, now: Date = new Date()): DetailContent {
  const earned = detail.earnedAt !== null;
  const nextOpen = detail.remaining != null && detail.remaining > 0;
  const gone = isGone(detail.badge.month, detail.badge.kind, earned, now);
  const page = pageCopy(detail, earned, gone);
  const chasing = Boolean(detail.badge.levels) && nextOpen && !gone;

  return {
    name: detail.badge.name,
    ...page,
    earned,
    nextOpen: chasing,
    gone,
    canPin: earned,
    level: asLevel(detail.level),
    count: detail.count,
    remaining: detail.remaining,
    nextMetal: chasing || (!earned && detail.badge.levels) ? nextLevelName(detail.level) : null,
    contestMetric: detail.badge.metric ?? undefined,
  };
}

function pageCopy(
  detail: BadgesDetailOutput,
  earned: boolean,
  gone: boolean,
): Pick<DetailContent, 'showName' | 'headline' | 'support' | 'pill' | 'ratio'> {
  const ratio = ratioFor(detail);
  const nextStillOpen = detail.remaining != null && detail.remaining > 0;
  const chasing = Boolean(detail.badge.levels) && !gone && (!earned || nextStillOpen);

  const unwon = earned ? undefined : UNWON_COPY[detail.badge.id];
  if (unwon) {
    return { showName: true, ...unwon, pill: null, ratio: null };
  }

  if (!chasing) {
    return {
      showName: false,
      headline: detail.badge.name,
      support: detail.badge.story,
      pill: earned ? rarityPill(detail.rarity, 'it') : null,
      ratio: null,
    };
  }

  const close = ratio != null && ratio >= CLOSE_RATIO;
  const copy = countedCopy(detail) ?? (close ? closeCopy(detail) : farCopy(detail));
  return {
    showName: true,
    headline: copy.headline,
    support: copy.support,
    pill: earned ? rarityPill(detail.nextRarity ?? null, nextLevelName(detail.level)) : null,
    ratio,
  };
}

function ratioFor(detail: BadgesDetailOutput): number | null {
  const threshold = nextThreshold(detail);
  if (threshold == null || threshold <= 0) {
    return null;
  }

  return Math.min(1, (detail.best ?? 0) / threshold);
}

function nextThreshold(detail: BadgesDetailOutput): number | null {
  const levels = detail.badge.levels;
  if (!levels || detail.level >= 3) {
    return null;
  }

  return levels.thresholds[detail.level] ?? null;
}

function countedCopy(detail: BadgesDetailOutput): { headline: string; support: string } | null {
  const unit = detail.badge.levels?.unit;
  const target = nextThreshold(detail) ?? 0;
  const done = detail.best ?? 0;
  const left = Math.max(0, target - done);

  if (unit === 'best_days') {
    return { headline: BOOK_COPY.beatRecordOn(target), support: BOOK_COPY.doneToGo(done, left) };
  }

  if (unit === 'days_moved') {
    return { headline: BOOK_COPY.activeDays(target), support: BOOK_COPY.doneToGo(done, left) };
  }

  // Weeks have to be in a row, so a best run is not progress that can be topped up.
  if (unit === 'weeks') {
    return { headline: BOOK_COPY.activeWeeks(target), support: BOOK_COPY.bestRun(done) };
  }

  return null;
}

function closeCopy(detail: BadgesDetailOutput): { headline: string; support: string } {
  const unit = detail.badge.levels?.unit ?? 'reps';
  const remaining = detail.remaining ?? 0;
  const first = detail.earnedAt === null;
  const metal = nextLevelName(detail.level);
  return {
    headline: closeHeadline(unit, remaining, first, metal),
    support: closeSupport(unit, detail.best ?? 0),
  };
}

function closeHeadline(
  unit: BadgeLevels['unit'],
  remaining: number,
  first: boolean,
  metal: string,
): string {
  if (unit === 'seconds') {
    return first
      ? BOOK_COPY.closeSecondsFirst(remaining)
      : BOOK_COPY.closeSeconds(remaining, metal);
  }

  if (unit === 'metres') {
    const amount = formatKm(remaining);
    return first ? BOOK_COPY.closeMetresFirst(amount) : BOOK_COPY.closeMetres(amount, metal);
  }

  if (unit === 'days') {
    return first ? BOOK_COPY.closeDaysFirst(remaining) : BOOK_COPY.closeDays(remaining, metal);
  }

  return first ? BOOK_COPY.closeMoreFirst(remaining) : BOOK_COPY.closeMore(remaining, metal);
}

function closeSupport(unit: BadgeLevels['unit'], best: number): string {
  if (unit === 'seconds') {
    return BOOK_COPY.alreadyHeld(formatDuration(best));
  }

  if (unit === 'metres') {
    return BOOK_COPY.alreadyWalked(formatKm(best));
  }

  if (unit === 'days') {
    return BOOK_COPY.alreadyDays(best);
  }

  return BOOK_COPY.alreadyDone(String(best));
}

function farCopy(detail: BadgesDetailOutput): { headline: string; support: string } {
  const unit = detail.badge.levels?.unit ?? 'reps';
  const best = detail.best ?? 0;
  const nextName = titleCase(nextLevelName(detail.level));
  const threshold = nextThreshold(detail) ?? 0;

  if (best <= 0) {
    return {
      headline: BOOK_COPY.firstMark,
      support: BOOK_COPY.levelAt(nextName, formatBest(threshold, unit)),
    };
  }

  if (unit === 'days') {
    return {
      headline: BOOK_COPY.dayKeepGoing(best),
      support: BOOK_COPY.levelAtDays(nextName, threshold),
    };
  }

  return {
    headline: BOOK_COPY.beatYour(formatBest(best, unit)),
    support: unit === 'reps' ? BOOK_COPY.oneMoreBest : BOOK_COPY.anyMoreBest,
  };
}

function formatBest(value: number, unit: BadgeLevels['unit']): string {
  if (unit === 'seconds') {
    return formatDuration(value);
  }

  if (unit === 'metres') {
    return formatKm(value);
  }

  if (unit === 'days') {
    return `${value} days`;
  }

  return String(value);
}

function rarityPill(rarity: BadgeRarity | null | undefined, metal: string): string | null {
  if (rarity == null) {
    return null;
  }

  if (rarity.holders === 0 || rarity.share === 0) {
    return metal === 'it' ? BOOK_COPY.nobodyHasIt : BOOK_COPY.nobodyHasMetal(metal);
  }

  const percent = formatRarityPercent(rarity.share);
  const figure = Number.parseInt(percent, 10);
  if (metal === 'it') {
    return figure > 5 ? BOOK_COPY.rarityOwnPlain(percent) : BOOK_COPY.rarityOwn(percent);
  }

  return figure > 5
    ? BOOK_COPY.rarityNextPlain(percent, metal)
    : BOOK_COPY.rarityNext(percent, metal);
}

function nextLevelName(level: number): string {
  return (LEVEL_NAME[Math.min(level + 1, 3)] ?? BOOK_COPY.gold).toLowerCase();
}

function titleCase(value: string): string {
  return value.length === 0 ? value : `${value[0]?.toUpperCase() ?? ''}${value.slice(1)}`;
}

function isGone(
  month: string | undefined,
  kind: BadgesDetailOutput['badge']['kind'],
  earned: boolean,
  now: Date,
): boolean {
  if (kind !== 'limited' || earned || !month) {
    return false;
  }

  const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return month < current;
}

function asLevel(level: number): BadgeLevel {
  if (level === 1 || level === 2 || level === 3) {
    return level;
  }

  return 0;
}
