import type { MatchMetric, StickersDetailOutput } from '@product/contract';
import { DECK_KIND_BY_METRIC, type DeckCardKind } from '@/components/deck';
import { MATCH_METRIC_LABEL, MATCH_METRIC_UNIT } from '@/components/matches/match-metric';
import { formatRarityPercent } from './announcement-content';
import { BOOK_COPY } from './constants/book-copy';
import { formatHold, formatKm, formatProofDay, formatShortDay } from './sticker-format';
import type { StickerLevel } from './types';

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
  level: StickerLevel;
  contestMetric?: MatchMetric;
};

export function detailContent(detail: StickersDetailOutput, now: Date = new Date()): DetailContent {
  const { sticker } = detail;
  const earned = detail.earnedAt !== null;
  const nextOpen = detail.remaining != null && detail.remaining > 0;
  const gone = isGone(sticker.month, sticker.kind, earned, now);
  const metric = sticker.metric;

  return {
    eyebrow: eyebrowFor(sticker.tone, metric, sticker.group),
    kind: cardKindFor(metric, sticker.tone),
    name: sticker.name,
    line: sticker.story,
    ...numeralFor(detail, nextOpen),
    rule: ruleFor(sticker),
    ladder: ladderFor(detail),
    proofTitle: proofTitleFor(detail, earned),
    proofMeta: proofMetaFor(detail),
    proofClipId: detail.proof?.proofClipId ?? null,
    earned,
    nextOpen: nextOpen && !gone,
    gone,
    canPin: earned,
    level: asLevel(detail.level),
    contestMetric: metric ?? undefined,
  };
}

function numeralFor(
  detail: StickersDetailOutput,
  nextOpen: boolean,
): { numeral: string; caption: string } {
  if (nextOpen && detail.remaining != null) {
    return {
      numeral: formatAmount(detail.remaining, detail.sticker),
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

  if (detail.sticker.levels) {
    const threshold = detail.sticker.levels.thresholds[Math.max(detail.level, 1) - 1] ?? 0;
    return {
      numeral: formatAmount(threshold, detail.sticker),
      caption: unitFor(detail),
    };
  }

  return { numeral: detail.sticker.name, caption: detail.sticker.story };
}

function ladderFor(detail: StickersDetailOutput): readonly DetailLadderStep[] | null {
  if (!detail.sticker.levels || detail.ladder.length === 0) {
    return null;
  }

  return detail.ladder.map((step) => {
    const held = step.earnedAt !== null;
    const isNext = !held && detail.level === step.level - 1;
    const best = detail.best ?? 0;
    return {
      name: LEVEL_NAME[step.level] ?? '',
      need: formatAmount(step.threshold, detail.sticker),
      held,
      when: step.earnedAt ? formatShortDay(step.earnedAt) : null,
      best: isNext ? BOOK_COPY.best(formatAmount(best, detail.sticker)) : null,
      progress: isNext && step.threshold > 0 ? Math.min(1, best / step.threshold) : null,
    };
  });
}

function proofTitleFor(detail: StickersDetailOutput, earned: boolean): string | null {
  if (!detail.proof && detail.best == null) {
    return null;
  }

  if (!earned && detail.best != null) {
    return BOOK_COPY.yourBest(formatAmount(detail.best, detail.sticker));
  }

  return detail.proof?.summary ?? null;
}

function proofMetaFor(detail: StickersDetailOutput): string | null {
  if (!detail.earnedAt && detail.best == null) {
    return null;
  }

  const day = detail.earnedAt ? formatProofDay(detail.earnedAt) : null;
  if (detail.proof?.proofClipId) {
    return day ? `${day} · ${BOOK_COPY.watchClip}` : BOOK_COPY.watchClip;
  }

  return day;
}

function ruleFor(sticker: StickersDetailOutput['sticker']): string {
  if (sticker.metric === 'walk') {
    return BOOK_COPY.howToEarnWalk;
  }

  if (sticker.group === 'strength') {
    return BOOK_COPY.howToEarnCamera;
  }

  return sticker.howToEarn;
}

function eyebrowFor(
  tone: StickersDetailOutput['sticker']['tone'],
  metric: MatchMetric | null,
  group: StickersDetailOutput['sticker']['group'],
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
  tone: StickersDetailOutput['sticker']['tone'],
): DeckCardKind | 'streak' {
  if (tone === 'amber') {
    return 'streak';
  }

  if (!metric) {
    return 'strength';
  }

  return DECK_KIND_BY_METRIC[metric] ?? 'strength';
}

function unitFor(detail: StickersDetailOutput): string {
  const unit = detail.sticker.levels?.unit;
  if (unit === 'days') {
    return 'days running';
  }

  if (unit === 'metres') {
    return 'in one walk';
  }

  if (unit === 'seconds') {
    return 'in one set';
  }

  if (detail.sticker.metric) {
    return `${MATCH_METRIC_UNIT[detail.sticker.metric]} in one set`;
  }

  return 'in one set';
}

function formatAmount(value: number, sticker: StickersDetailOutput['sticker']): string {
  const unit = sticker.levels?.unit;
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
  kind: StickersDetailOutput['sticker']['kind'],
  earned: boolean,
  now: Date,
): boolean {
  if (kind !== 'limited' || earned || !month) {
    return false;
  }

  const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return month < current;
}

function asLevel(level: number): StickerLevel {
  if (level === 1 || level === 2 || level === 3) {
    return level;
  }

  return 0;
}
