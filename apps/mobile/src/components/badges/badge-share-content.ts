import type { BadgeDefinition, BadgeLevels, BadgesDetailOutput } from '@product/contract';
import { firstNameFrom } from '@/lib/public-name';
import { formatDuration, formatKm, formatShortDay } from './badge-format';
import {
  BADGE_SHARE_CARD_COLOURS,
  BADGE_SHARE_CHIP_FILL,
  BADGE_SHARE_COPY,
  BADGE_SHARE_FRAME_STOPS,
  BADGE_SHARE_GOLD_INK,
  BADGE_SHARE_INK,
  BADGE_SHARE_LINE_BY_ID,
  BADGE_SHARE_STORY_IDS,
  BADGE_SHARE_UNLOCK_COLOURS,
  type BadgeShareCardColours,
  type BadgeShareFrame,
  type BadgeSharePaletteKey,
  type BadgeShareUnlockColours,
} from './constants/badge-share';
import type { BadgeLevel } from './types';

export type BadgeShareMoment = 'unlock' | 'card';
export type BadgeShareSize = 'tall' | 'chat';

export interface BadgeShareStat {
  label: string;
  value: string;
}

export interface BadgeShareContent {
  moment: BadgeShareMoment;
  name: string;
  nameLines: readonly string[];
  line: string;
  chip: string;
  chipFill: string;
  frame: BadgeShareFrame;
  frameStops: readonly [string, string, string, string];
  unlock: BadgeShareUnlockColours;
  card: BadgeShareCardColours;
  ink: string;
  stats: readonly BadgeShareStat[];
}

export interface BadgeShareContentInput {
  badge: BadgeDefinition;
  sharedLevel: BadgeLevel;
  moment: BadgeShareMoment;
  size: BadgeShareSize;
  detail: BadgesDetailOutput | null;
  ownerName: string | null | undefined;
  now?: Date;
}

export function parseBadgeShareMoment(value: string | undefined): BadgeShareMoment {
  return value === 'unlock' ? 'unlock' : 'card';
}

export function badgeShareContent(input: BadgeShareContentInput): BadgeShareContent {
  const palette = paletteKey(input.badge, input.sharedLevel);
  const frame = frameFor(input.badge, input.sharedLevel);
  const goldUnlock = palette === 'gold';

  return {
    moment: input.moment,
    name: input.badge.name,
    nameLines: unlockNameLines(input.badge.name, input.size),
    line: shareLine(input),
    chip: chipLabel(input.badge, input.sharedLevel),
    chipFill: chipFill(input.badge, input.sharedLevel),
    frame,
    frameStops: BADGE_SHARE_FRAME_STOPS[frame],
    unlock: BADGE_SHARE_UNLOCK_COLOURS[palette],
    card: BADGE_SHARE_CARD_COLOURS[cardPaletteKey(input.badge)],
    ink: goldUnlock ? BADGE_SHARE_GOLD_INK : BADGE_SHARE_INK,
    stats: cardStats(input),
  };
}

export function unlockNameLines(name: string, size: BadgeShareSize): readonly string[] {
  if (size === 'chat' || name.length <= 9) {
    return [name];
  }

  const words = name.split(' ');
  if (words.length < 2) {
    return [name];
  }

  let bestIndex = 1;
  let bestDiff = Number.POSITIVE_INFINITY;
  for (let index = 1; index < words.length; index += 1) {
    const left = words.slice(0, index).join(' ');
    const right = words.slice(index).join(' ');
    const diff = Math.abs(left.length - right.length);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIndex = index;
    }
  }

  return [words.slice(0, bestIndex).join(' '), words.slice(bestIndex).join(' ')];
}

export function shareBestValue(input: {
  sharedLevel: BadgeLevel;
  heldLevel: number;
  best: number | null;
  threshold: number;
}): number {
  if (
    input.best !== null &&
    input.sharedLevel === input.heldLevel &&
    input.best >= input.threshold
  ) {
    return input.best;
  }

  return input.threshold;
}

export function formatShareAmount(value: number, unit: BadgeLevels['unit']): string {
  switch (unit) {
    case 'reps':
      return String(value);
    case 'seconds':
      return formatDuration(value);
    case 'metres':
      return formatKm(value);
    case 'days':
    case 'weeks':
    case 'days_moved':
    case 'best_days':
      return String(value);
    default: {
      const exhaustive: never = unit;
      return exhaustive;
    }
  }
}

export function formatShareBestStat(value: number, unit: BadgeLevels['unit']): string {
  if (unit === 'days' || unit === 'days_moved' || unit === 'best_days') {
    return `${value} days`;
  }

  if (unit === 'weeks') {
    return `${value} weeks`;
  }

  return formatShareAmount(value, unit);
}

export function formatShareEarnedDay(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const day = formatShortDay(iso);
  if (date.getFullYear() === now.getFullYear()) {
    return day;
  }

  return `${day} ${date.getFullYear()}`;
}

export function formatWonCount(count: number): string {
  return count <= 1 ? BADGE_SHARE_COPY.once : BADGE_SHARE_COPY.times(count);
}

export function shareOwnerFirstName(fullName: string | null | undefined): string {
  return firstNameFrom(fullName);
}

function shareLine(input: BadgeShareContentInput): string {
  if (input.badge.kind === 'ladder' && input.badge.levels && input.moment === 'unlock') {
    return ladderUnlockLine(input);
  }

  if (input.badge.kind === 'ladder') {
    return input.badge.story;
  }

  if (input.badge.kind === 'limited') {
    return withFullStop(input.badge.howToEarn);
  }

  if (BADGE_SHARE_STORY_IDS.has(input.badge.id)) {
    return input.badge.story;
  }

  return BADGE_SHARE_LINE_BY_ID[input.badge.id] ?? input.badge.story;
}

function ladderUnlockLine(input: BadgeShareContentInput): string {
  const levels = input.badge.levels;
  if (!levels) {
    return input.badge.story;
  }

  const threshold = levels.thresholds[Math.max(input.sharedLevel, 1) - 1] ?? levels.thresholds[0];
  const best = shareBestValue({
    sharedLevel: input.sharedLevel,
    heldLevel: input.detail?.level ?? 0,
    best: input.detail?.best ?? null,
    threshold,
  });
  const amount = formatShareAmount(best, levels.unit);
  const levelName = levelNameFor(input.sharedLevel);

  switch (levels.unit) {
    case 'reps':
      return BADGE_SHARE_COPY.repsLine(amount, levelName);
    case 'seconds':
      return BADGE_SHARE_COPY.secondsLine(amount, levelName);
    case 'metres':
      return BADGE_SHARE_COPY.metresLine(amount, levelName);
    case 'days':
      return BADGE_SHARE_COPY.daysLine(amount, levelName);
    case 'weeks':
      return BADGE_SHARE_COPY.weeksLine(amount, levelName);
    case 'days_moved':
      return BADGE_SHARE_COPY.daysMovedLine(amount, levelName);
    case 'best_days':
      return BADGE_SHARE_COPY.bestDaysLine(amount, levelName);
    default: {
      const exhaustive: never = levels.unit;
      return exhaustive;
    }
  }
}

function cardStats(input: BadgeShareContentInput): readonly BadgeShareStat[] {
  const stats: BadgeShareStat[] = [];
  const levels = input.badge.levels;

  if (input.badge.kind === 'ladder' && levels) {
    const threshold = levels.thresholds[Math.max(input.sharedLevel, 1) - 1] ?? levels.thresholds[0];
    const best = shareBestValue({
      sharedLevel: input.sharedLevel,
      heldLevel: input.detail?.level ?? 0,
      best: input.detail?.best ?? null,
      threshold,
    });
    stats.push({
      label: bestLabel(levels.unit),
      value: formatShareBestStat(best, levels.unit),
    });
  } else if (input.badge.kind === 'repeatable') {
    stats.push({
      label: BADGE_SHARE_COPY.won,
      value: formatWonCount(input.detail?.count ?? 1),
    });
  }

  const earnedAt = earnedAtFor(input);
  if (earnedAt) {
    stats.push({
      label: BADGE_SHARE_COPY.earned,
      value: formatShareEarnedDay(earnedAt, input.now),
    });
  }

  const owner = shareOwnerFirstName(input.ownerName);
  if (owner.length > 0) {
    stats.push({
      label: BADGE_SHARE_COPY.owner,
      value: owner,
    });
  }

  return stats;
}

function earnedAtFor(input: BadgeShareContentInput): string | null {
  if (!input.detail) {
    return null;
  }

  const shared = input.detail.ladder.find((step) => step.level === input.sharedLevel);
  return shared?.earnedAt ?? input.detail.earnedAt;
}

function paletteKey(badge: BadgeDefinition, level: BadgeLevel): BadgeSharePaletteKey {
  if (level === 3 || badge.id === 'year_one') {
    return 'gold';
  }

  return cardPaletteKey(badge);
}

function cardPaletteKey(badge: BadgeDefinition): Exclude<BadgeSharePaletteKey, 'gold'> {
  if (badge.id === 'long_way_round') {
    return 'long_way_round';
  }

  return badge.group;
}

function frameFor(badge: BadgeDefinition, level: BadgeLevel): BadgeShareFrame {
  if (badge.id === 'year_one') {
    return 'gold';
  }

  if (level === 1) {
    return 'bronze';
  }
  if (level === 2) {
    return 'silver';
  }
  if (level === 3) {
    return 'gold';
  }

  if (badge.group === 'hidden') {
    return 'hidden';
  }
  if (badge.group === 'limited') {
    return 'limited';
  }
  if (badge.group === 'contests') {
    return 'contest';
  }

  return 'gold';
}

function chipLabel(badge: BadgeDefinition, level: BadgeLevel): string {
  if (badge.id === 'year_one') {
    return BADGE_SHARE_COPY.streak;
  }
  if (level === 1) {
    return BADGE_SHARE_COPY.bronze;
  }
  if (level === 2) {
    return BADGE_SHARE_COPY.silver;
  }
  if (level === 3) {
    return BADGE_SHARE_COPY.gold;
  }
  if (badge.group === 'hidden') {
    return BADGE_SHARE_COPY.hidden;
  }
  if (badge.group === 'limited') {
    return BADGE_SHARE_COPY.limited;
  }

  return BADGE_SHARE_COPY.contest;
}

function chipFill(badge: BadgeDefinition, level: BadgeLevel): string {
  if (level === 1) {
    return BADGE_SHARE_CHIP_FILL.bronze;
  }
  if (level === 3 && badge.id !== 'year_one') {
    return BADGE_SHARE_CHIP_FILL.gold;
  }

  return BADGE_SHARE_CHIP_FILL.other;
}

function levelNameFor(level: BadgeLevel): string {
  if (level === 2) {
    return BADGE_SHARE_COPY.silver;
  }
  if (level === 3) {
    return BADGE_SHARE_COPY.gold;
  }

  return BADGE_SHARE_COPY.bronze;
}

function bestLabel(unit: BadgeLevels['unit']): string {
  switch (unit) {
    case 'reps':
      return BADGE_SHARE_COPY.bestSet;
    case 'seconds':
      return BADGE_SHARE_COPY.bestHold;
    case 'metres':
      return BADGE_SHARE_COPY.bestWalk;
    case 'days':
      return BADGE_SHARE_COPY.bestRun;
    case 'weeks':
      return BADGE_SHARE_COPY.bestStreak;
    case 'days_moved':
      return BADGE_SHARE_COPY.daysMoved;
    case 'best_days':
      return BADGE_SHARE_COPY.bestDays;
    default: {
      const exhaustive: never = unit;
      return exhaustive;
    }
  }
}

function withFullStop(text: string): string {
  return text.endsWith('.') ? text : `${text}.`;
}
