import type { BadgeLevels, BadgeRarity, MatchMetric, BadgesDetailOutput } from '@product/contract';
import { DECK_KIND_BY_METRIC, type DeckCardKind } from '@/components/deck';
import { MATCH_METRIC_LABEL, MATCH_METRIC_UNIT } from '@/components/matches/match-metric';
import { formatRarityPercent } from './announcement-content';
import { BOOK_COPY } from './constants/book-copy';
import {
  formatDuration,
  formatHold,
  formatKm,
  formatProofDay,
  formatShortDay,
} from './badge-format';
import type { BadgeLevel } from './types';

const LEVEL_NAME = ['', BOOK_COPY.bronze, BOOK_COPY.silver, BOOK_COPY.gold] as const;

export type DetailLadderStep = {
  name: string;
  need: string;
  held: boolean;
  when: string | null;
  best: string | null;
  progress: number | null;
};

export type DetailContent = {
  eyebrow: string;
  kind: DeckCardKind | 'streak';
  name: string;
  line: string;
  numeral: string;
  caption: string;
  rule: string;
  ladder: readonly DetailLadderStep[] | null;
  proofTitle: string | null;
  proofMeta: string | null;
  proofClipId: string | null;
  earned: boolean;
  nextOpen: boolean;
  gone: boolean;
  canPin: boolean;
  level: BadgeLevel;
  count: number;
  contestMetric?: MatchMetric;
  /** Small name above a motivation headline. Empty keeps its height. */
  showName: boolean;
  headline: string;
  /** Line under the headline. */
  support: string;
  pill: string | null;
  /** best / next threshold, 0 to 1. Null when there is no next metal. */
  ratio: number | null;
};

export function detailContent(detail: BadgesDetailOutput, now: Date = new Date()): DetailContent {
  const { badge } = detail;
  const earned = detail.earnedAt !== null;
  const nextOpen = detail.remaining != null && detail.remaining > 0;
  const gone = isGone(badge.month, badge.kind, earned, now);
  const metric = badge.metric;

  const page = pageCopy(detail, earned, gone);

  return {
    eyebrow: eyebrowFor(badge.tone, metric, badge.group),
    kind: cardKindFor(metric, badge.tone),
    name: badge.name,
    line: badge.story,
    ...numeralFor(detail, nextOpen),
    rule: ruleFor(badge),
    ladder: ladderFor(detail),
    proofTitle: proofTitleFor(detail, earned),
    proofMeta: proofMetaFor(detail),
    proofClipId: detail.proof?.proofClipId ?? null,
    earned,
    nextOpen: nextOpen && !gone,
    gone,
    canPin: earned,
    level: asLevel(detail.level),
    count: detail.count,
    contestMetric: metric ?? undefined,
    ...page,
  };
}

const CLOSE_RATIO = 0.5;

function pageCopy(
  detail: BadgesDetailOutput,
  earned: boolean,
  gone: boolean,
): Pick<DetailContent, 'showName' | 'headline' | 'support' | 'pill' | 'ratio'> {
  const ratio = ratioFor(detail);
  const nextStillOpen = detail.remaining != null && detail.remaining > 0;
  const chasing = Boolean(detail.badge.levels) && !gone && (!earned || nextStillOpen);

  if (!chasing) {
    return {
      showName: false,
      headline: detail.badge.name,
      support: detail.badge.story,
      pill: earned ? rarityPill(detail.rarity, 'it') : null,
      ratio: null,
    };
  }

  const copy = ratio != null && ratio >= CLOSE_RATIO ? closeCopy(detail) : farCopy(detail);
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
    return first ? BOOK_COPY.closeSecondsFirst(remaining) : BOOK_COPY.closeSeconds(remaining, metal);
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

  return figure > 5 ? BOOK_COPY.rarityNextPlain(percent, metal) : BOOK_COPY.rarityNext(percent, metal);
}

function titleCase(value: string): string {
  return value.length === 0 ? value : `${value[0]?.toUpperCase() ?? ''}${value.slice(1)}`;
}

function numeralFor(
  detail: BadgesDetailOutput,
  nextOpen: boolean,
): { numeral: string; caption: string } {
  if (nextOpen && detail.remaining != null) {
    return {
      numeral: formatAmount(detail.remaining, detail.badge),
      caption: BOOK_COPY.moreFor(
        String(detail.remaining),
        unitFor(detail),
        nextLevelName(detail.level),
      ),
    };
  }

  if (detail.rarity) {
    return {
      numeral: formatRarityPercent(detail.rarity.share),
      caption: BOOK_COPY.ofMembers,
    };
  }

  if (detail.badge.levels) {
    const threshold = detail.badge.levels.thresholds[Math.max(detail.level, 1) - 1] ?? 0;
    return {
      numeral: formatAmount(threshold, detail.badge),
      caption: unitFor(detail),
    };
  }

  return { numeral: detail.badge.name, caption: detail.badge.story };
}

function ladderFor(detail: BadgesDetailOutput): readonly DetailLadderStep[] | null {
  if (!detail.badge.levels || detail.ladder.length === 0) {
    return null;
  }

  return detail.ladder.map((step) => {
    const held = step.earnedAt !== null;
    const isNext = !held && detail.level === step.level - 1;
    const best = detail.best ?? 0;
    return {
      name: LEVEL_NAME[step.level] ?? '',
      need: formatAmount(step.threshold, detail.badge),
      held,
      when: step.earnedAt ? formatShortDay(step.earnedAt) : null,
      best: isNext ? BOOK_COPY.best(formatAmount(best, detail.badge)) : null,
      progress: isNext && step.threshold > 0 ? Math.min(1, best / step.threshold) : null,
    };
  });
}

function proofTitleFor(detail: BadgesDetailOutput, earned: boolean): string | null {
  if (!detail.proof && detail.best == null) {
    return null;
  }

  if (!earned && detail.best != null) {
    return BOOK_COPY.yourBest(formatAmount(detail.best, detail.badge));
  }

  return detail.proof?.summary ?? null;
}

function proofMetaFor(detail: BadgesDetailOutput): string | null {
  if (!detail.earnedAt && detail.best == null) {
    return null;
  }

  const day = detail.earnedAt ? formatProofDay(detail.earnedAt) : null;
  if (detail.proof?.proofClipId) {
    return day ? `${day} · ${BOOK_COPY.watchClip}` : BOOK_COPY.watchClip;
  }

  return day;
}

function ruleFor(badge: BadgesDetailOutput['badge']): string {
  if (badge.metric === 'walk') {
    return BOOK_COPY.howToEarnWalk;
  }

  if (badge.group === 'strength') {
    return BOOK_COPY.howToEarnCamera;
  }

  return badge.howToEarn;
}

function eyebrowFor(
  tone: BadgesDetailOutput['badge']['tone'],
  metric: MatchMetric | null,
  group: BadgesDetailOutput['badge']['group'],
): string {
  if (metric) {
    return MATCH_METRIC_LABEL[metric];
  }

  if (tone === 'contest') {
    return 'Contest';
  }

  if (group === 'runs') {
    return 'On a run';
  }

  if (group === 'limited') {
    return 'This month';
  }

  return 'Beatset';
}

function cardKindFor(
  metric: MatchMetric | null,
  tone: BadgesDetailOutput['badge']['tone'],
): DeckCardKind | 'streak' {
  if (tone === 'amber' || tone === 'contest') {
    return 'streak';
  }

  if (!metric) {
    return 'strength';
  }

  return DECK_KIND_BY_METRIC[metric] ?? 'strength';
}

function unitFor(detail: BadgesDetailOutput): string {
  const unit = detail.badge.levels?.unit;
  if (unit === 'days') {
    return 'days running';
  }

  if (unit === 'metres') {
    return 'in one walk';
  }

  if (unit === 'seconds') {
    return 'in one set';
  }

  if (detail.badge.metric) {
    return `${MATCH_METRIC_UNIT[detail.badge.metric]} in one set`;
  }

  return 'in one set';
}

function formatAmount(value: number, badge: BadgesDetailOutput['badge']): string {
  const unit = badge.levels?.unit;
  if (unit === 'seconds') {
    return formatHold(value);
  }

  if (unit === 'metres') {
    return formatKm(value);
  }

  return String(value);
}

function nextLevelName(level: number): string {
  return (LEVEL_NAME[Math.min(level + 1, 3)] ?? BOOK_COPY.gold).toLowerCase();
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
