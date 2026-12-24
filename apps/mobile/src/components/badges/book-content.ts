import type { BadgeBookEntry, BadgeBookSlot, BadgesBookOutput } from '@product/contract';
import { BOOK_COPY } from './constants/book-copy';
import { formatLongDay, formatHold, formatKm } from './badge-format';
import { type BadgeLevel, type BadgeState, type BadgeVisual, visualOf } from './types';

export type BookSectionId = 'this_month' | 'strength' | 'runs' | 'contests' | 'hidden' | 'limited';

/** What a hidden, unfound badge draws: a dark hexagon with a "?". */
export const HIDDEN_VISUAL: BadgeVisual = { id: 'hidden', group: 'hidden', levels: null };

export type BookTile = {
  key: string;
  badgeId: string | null;
  name: string;
  stateLine: string;
  state: BadgeState;
  level: BadgeLevel;
  visual: BadgeVisual;
  /** Times earned, for repeatable badges. */
  count: number;
  /** Earned date, ISO, for sorting the newest. */
  earnedAt: string | null;
  progress: number | null;
  isNew: boolean;
  accessibilityLabel: string;
};

export type BookSection = {
  id: BookSectionId;
  title: string;
  meta: string;
  tiles: BookTile[];
};

const LEVEL_NAME = ['', BOOK_COPY.bronze, BOOK_COPY.silver, BOOK_COPY.gold] as const;

export function bookSummary(
  book: BadgesBookOutput,
  formatPercent: (share: number) => string,
): string {
  const count = BOOK_COPY.ofTotal(book.earnedCount, book.totalCount);
  if (!book.rarestHeld) {
    return count;
  }

  const heldBy = book.rarestHeld.rarity ? formatPercent(book.rarestHeld.rarity.share) : null;
  return `${count} · ${BOOK_COPY.rarest(book.rarestHeld.name, heldBy)}`;
}

export function bookSections(
  book: BadgesBookOutput,
  currentMonth: string,
  daysLeft: number,
): BookSection[] {
  const newestId = newestEarnedId(book.slots);
  const sections: BookSection[] = [];

  const thisMonth = limitedSlots(book.slots, (month) => month === currentMonth);
  if (thisMonth.length > 0) {
    sections.push({
      id: 'this_month',
      title: BOOK_COPY.thisMonth,
      meta: BOOK_COPY.daysLeft(daysLeft),
      tiles: thisMonth.map((slot, index) =>
        tileFromSlot(slot, newestId, `month-${index}`, currentMonth),
      ),
    });
  }

  sections.push(
    groupSection('strength', BOOK_COPY.strength, book.slots, newestId, currentMonth),
    groupSection('runs', BOOK_COPY.runs, book.slots, newestId, currentMonth),
    groupSection('contests', BOOK_COPY.contests, book.slots, newestId, currentMonth),
    hiddenSection(book.slots, newestId),
  );

  const pastLimited = limitedSlots(book.slots, (month) => month < currentMonth);
  if (pastLimited.length > 0) {
    sections.push({
      id: 'limited',
      title: BOOK_COPY.limited,
      meta: BOOK_COPY.groupCount(earnedCount(pastLimited), pastLimited.length),
      tiles: pastLimited.map((slot, index) =>
        tileFromSlot(slot, newestId, `limited-${index}`, currentMonth),
      ),
    });
  }

  return sections.filter((section) => section.tiles.length > 0);
}

function groupSection(
  group: BadgeBookEntry['badge']['group'],
  title: string,
  slots: readonly BadgeBookSlot[],
  newestId: string | null,
  currentMonth: string,
): BookSection {
  const entries = slots.filter(
    (slot): slot is BadgeBookEntry => slot.hidden === false && slot.badge.group === group,
  );

  return {
    id: group,
    title,
    meta: BOOK_COPY.groupCount(earnedCount(entries), entries.length),
    tiles: entries.map((slot, index) =>
      tileFromSlot(slot, newestId, `${group}-${index}`, currentMonth),
    ),
  };
}

function hiddenSection(slots: readonly BadgeBookSlot[], newestId: string | null): BookSection {
  const tiles: BookTile[] = [];
  let earned = 0;
  let total = 0;

  slots.forEach((slot, index) => {
    if (slot.hidden) {
      total += 1;
      tiles.push(hiddenTile(`hidden-${index}`));
      return;
    }

    if (slot.badge.group !== 'hidden') {
      return;
    }

    total += 1;
    if (slot.earnedAt) {
      earned += 1;
    }
    tiles.push(tileFromSlot(slot, newestId, `hidden-${index}`, ''));
  });

  return {
    id: 'hidden',
    title: BOOK_COPY.hidden,
    meta: BOOK_COPY.groupCount(earned, total),
    tiles,
  };
}

function tileFromSlot(
  slot: BadgeBookSlot,
  newestId: string | null,
  key: string,
  currentMonth: string,
): BookTile {
  if (slot.hidden) {
    return hiddenTile(key);
  }

  const earned = slot.earnedAt !== null;
  const gone = isGone(slot, currentMonth);
  const state: BadgeState = earned ? 'earned' : 'locked';

  return {
    key,
    badgeId: slot.badge.id,
    name: slot.badge.name,
    stateLine: stateLineFor(slot, gone),
    state,
    level: asLevel(slot.level),
    visual: visualOf(slot.badge),
    count: slot.count,
    earnedAt: slot.earnedAt,
    progress: progressFraction(slot, earned, gone),
    isNew: earned && slot.badge.id === newestId,
    accessibilityLabel: accessibilityFor(slot),
  };
}

function hiddenTile(key: string): BookTile {
  return {
    key,
    badgeId: null,
    name: '',
    stateLine: BOOK_COPY.keepPlaying,
    state: 'hidden',
    level: 0,
    visual: HIDDEN_VISUAL,
    count: 0,
    earnedAt: null,
    progress: null,
    isNew: false,
    accessibilityLabel: BOOK_COPY.hiddenLabel,
  };
}

function stateLineFor(slot: BadgeBookEntry, gone: boolean): string {
  if (gone) {
    return BOOK_COPY.gone;
  }

  if (slot.badge.kind === 'repeatable' && slot.earnedAt) {
    return BOOK_COPY.times(Math.max(slot.count, 1));
  }

  if (slot.earnedAt && slot.badge.kind === 'ladder') {
    return LEVEL_NAME[asLevel(slot.level)] ?? BOOK_COPY.earned;
  }

  if (slot.earnedAt) {
    return BOOK_COPY.earned;
  }

  if (slot.progress?.next != null) {
    return formattedOfNext(slot);
  }

  return BOOK_COPY.keepPlaying;
}

function formattedOfNext(slot: BadgeBookEntry): string {
  const best = slot.progress?.best ?? 0;
  const next = slot.progress?.next ?? 0;
  const unit = slot.badge.levels?.unit;
  if (unit === 'seconds' || unit === 'metres') {
    return `${formatProgressValue(best, unit)} of ${formatProgressValue(next, unit)}`;
  }

  return BOOK_COPY.ofNext(best, next);
}

function progressFraction(slot: BadgeBookEntry, earned: boolean, gone: boolean): number | null {
  if (gone || !slot.progress?.next) {
    return null;
  }

  if (earned && slot.badge.kind !== 'ladder') {
    return null;
  }

  if (slot.badge.kind === 'ladder' && slot.level >= 3) {
    return null;
  }

  return Math.min(1, slot.progress.best / slot.progress.next);
}

function accessibilityFor(slot: BadgeBookEntry): string {
  if (!slot.earnedAt) {
    if (slot.progress?.next != null) {
      return `${slot.badge.name}, not yet, ${slot.progress.best} of ${slot.progress.next}`;
    }

    return `${slot.badge.name}, not yet`;
  }

  const level =
    slot.badge.kind === 'ladder' ? `, ${LEVEL_NAME[asLevel(slot.level)]?.toLowerCase()}` : '';
  return `${slot.badge.name}${level}, earned ${formatLongDay(slot.earnedAt)}`;
}

function newestEarnedId(slots: readonly BadgeBookSlot[]): string | null {
  let newest: { id: string; at: string } | null = null;

  for (const slot of slots) {
    if (slot.hidden || !slot.earnedAt) {
      continue;
    }

    if (!newest || slot.earnedAt > newest.at) {
      newest = { id: slot.badge.id, at: slot.earnedAt };
    }
  }

  return newest?.id ?? null;
}

function limitedSlots(
  slots: readonly BadgeBookSlot[],
  match: (month: string) => boolean,
): BadgeBookEntry[] {
  return slots.filter((slot): slot is BadgeBookEntry => {
    if (slot.hidden || slot.badge.group !== 'limited' || !slot.badge.month) {
      return false;
    }

    return match(slot.badge.month);
  });
}

function earnedCount(slots: readonly BadgeBookEntry[]): number {
  return slots.filter((slot) => slot.earnedAt !== null).length;
}

function isGone(slot: BadgeBookEntry, currentMonth: string): boolean {
  return (
    slot.badge.kind === 'limited' &&
    slot.earnedAt === null &&
    Boolean(slot.badge.month && slot.badge.month < currentMonth)
  );
}

function asLevel(level: number): BadgeLevel {
  if (level === 1 || level === 2 || level === 3) {
    return level;
  }

  return 0;
}

export function formatProgressValue(
  value: number,
  unit: 'reps' | 'seconds' | 'metres' | 'days',
): string {
  if (unit === 'seconds') {
    return formatHold(value);
  }

  if (unit === 'metres') {
    return formatKm(value);
  }

  return String(value);
}

/** Every badge you can open, in book order: the pages of the badge sheet. */
export function sheetBadgeIds(sections: readonly BookSection[]): string[] {
  return sections.flatMap((section) =>
    section.tiles.flatMap((tile) => (tile.badgeId ? [tile.badgeId] : [])),
  );
}

/** Your newest earned badges, newest first: the strip on You. */
export function newestTiles(sections: readonly BookSection[], limit: number): BookTile[] {
  const seen = new Set<string>();
  return sections
    .flatMap((section) => section.tiles)
    .filter((tile) => {
      if (!tile.earnedAt || !tile.badgeId || seen.has(tile.badgeId)) {
        return false;
      }
      seen.add(tile.badgeId);
      return true;
    })
    .sort((a, b) => (b.earnedAt ?? '').localeCompare(a.earnedAt ?? ''))
    .slice(0, limit);
}
