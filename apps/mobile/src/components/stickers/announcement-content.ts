import type { MatchMetric, StickerPendingEvent } from '@product/contract';
import { DECK_KIND_BY_METRIC, type DeckCardKind } from '@/components/deck';
import { MATCH_METRIC_LABEL, MATCH_METRIC_UNIT } from '@/components/matches/match-metric';
import { ANNOUNCEMENT_COPY } from './constants/announcement-copy';
import type { StickerLevel } from './types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export type AnnouncementNumeral = {
  value: string;
  caption: string;
  /** When set, the numeral counts down from 100% to this share. */
  rarityShare: number | null;
};

export type AnnouncementLadderDisc = {
  label: string;
  held: boolean;
  isNew: boolean;
};

export type AnnouncementContent = {
  eyebrow: string;
  kind: DeckCardKind | 'streak';
  name: string;
  line: string;
  numeral: AnnouncementNumeral;
  proof: string;
  ladder: readonly AnnouncementLadderDisc[] | null;
  level: StickerLevel;
  contestMetric?: MatchMetric;
};

export function announcementContent(
  event: StickerPendingEvent,
  contestMetric?: MatchMetric,
): AnnouncementContent {
  const { sticker } = event;
  const kind = cardKindFor(sticker.metric, sticker.tone, contestMetric);
  const metric = sticker.metric ?? contestMetric ?? null;

  return {
    eyebrow: eyebrowFor(sticker.tone, metric, sticker.group),
    kind,
    name: sticker.name,
    line: sticker.story,
    numeral: numeralFor(event, metric),
    proof: proofFor(event),
    ladder: ladderFor(event),
    level: asLevel(event.level),
    contestMetric,
  };
}

/**
 * Rarity as a whole percentage, rounded up: 2.4% shows as 3%, and anything
 * above 0 shows at least 1%. The small allowance keeps float noise
 * (0.03 * 100 = 3.0000000000000004) from tipping an exact figure up a point.
 */
export function formatRarityPercent(share: number): string {
  const percent = Math.min(Math.max(share, 0), 1) * 100;
  return `${Math.ceil(percent - 1e-9)}%`;
}

function cardKindFor(
  metric: MatchMetric | null,
  tone: StickerPendingEvent['sticker']['tone'],
  contestMetric?: MatchMetric,
): DeckCardKind | 'streak' {
  if (tone === 'amber') {
    return 'streak';
  }

  const activity = metric ?? contestMetric;
  if (!activity) {
    return 'strength';
  }

  return DECK_KIND_BY_METRIC[activity] ?? 'strength';
}

function eyebrowFor(
  tone: StickerPendingEvent['sticker']['tone'],
  metric: MatchMetric | null,
  group: StickerPendingEvent['sticker']['group'],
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

function numeralFor(event: StickerPendingEvent, metric: MatchMetric | null): AnnouncementNumeral {
  if (event.rarity) {
    return {
      value: formatRarityPercent(event.rarity.share),
      caption: ANNOUNCEMENT_COPY.rarityOf,
      rarityShare: event.rarity.share,
    };
  }

  const threshold = event.sticker.levels?.thresholds[Math.max(event.level, 1) - 1];
  if (threshold != null && event.sticker.levels) {
    return {
      value: formatThreshold(threshold, event.sticker.levels.unit),
      caption: levelCaption(event.sticker.levels.unit, metric),
      rarityShare: null,
    };
  }

  return {
    value: event.sticker.name,
    caption: event.sticker.story,
    rarityShare: null,
  };
}

function ladderFor(event: StickerPendingEvent): readonly AnnouncementLadderDisc[] | null {
  const levels = event.sticker.levels;
  if (!levels) {
    return null;
  }

  return levels.thresholds.map((threshold, index) => {
    const level = index + 1;
    return {
      label: formatThreshold(threshold, levels.unit),
      held: event.level >= level,
      isNew: event.level === level,
    };
  });
}

function proofFor(event: StickerPendingEvent): string {
  return `${proofLead(event)} · ${formatProofDay(event.createdAt)}`;
}

function proofLead(event: StickerPendingEvent): string {
  if (event.sourceKind === 'match_attempt' || event.sourceKind === 'match_settled') {
    return ANNOUNCEMENT_COPY.onTheBoard;
  }

  if (event.sourceKind === 'streak') {
    return ANNOUNCEMENT_COPY.dayAfterDay;
  }

  if (event.sourceKind === 'deck_day') {
    return ANNOUNCEMENT_COPY.wholeDeck;
  }

  if (event.sticker.metric === 'walk') {
    return ANNOUNCEMENT_COPY.measuredByPhone;
  }

  return ANNOUNCEMENT_COPY.countedByCamera;
}

function formatProofDay(iso: string): string {
  const date = new Date(iso);
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

function formatThreshold(threshold: number, unit: 'reps' | 'seconds' | 'metres' | 'days'): string {
  if (unit === 'seconds') {
    return threshold % 60 === 0 ? `${threshold / 60} min` : `${threshold}s`;
  }

  if (unit === 'metres') {
    return `${threshold / 1_000} km`;
  }

  return String(threshold);
}

function levelCaption(
  unit: 'reps' | 'seconds' | 'metres' | 'days',
  metric: MatchMetric | null,
): string {
  if (unit === 'days') {
    return 'days running';
  }

  if (unit === 'metres') {
    return 'in one walk';
  }

  if (unit === 'seconds') {
    return 'in one set';
  }

  if (metric) {
    return `${MATCH_METRIC_UNIT[metric]} in one set`;
  }

  return 'in one set';
}

function asLevel(level: number): StickerLevel {
  if (level === 1 || level === 2 || level === 3) {
    return level;
  }

  return 0;
}
