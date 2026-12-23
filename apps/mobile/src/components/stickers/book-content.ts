import type {
  StickerBookEntry,
  StickerBookSlot,
  StickerShape,
  StickersBookOutput,
} from '@product/contract';
import { BOOK_COPY } from './constants/book-copy';
import { formatLongDay, formatHold, formatKm } from './sticker-format';
import type { StickerLevel, StickerState } from './types';

export type BookSectionId =
  'this_month' | 'firsts' | 'strength' | 'runs' | 'contests' | 'hidden' | 'limited';

export type BookTile = {
  key: string;
  stickerId: string | null;
  name: string;
  stateLine: string;
  state: StickerState;
  level: StickerLevel;
  shape: StickerShape;
  visual: StickerBookEntry['sticker'] | null;
  progress: number | null;
  isNew: boolean;
  accessibilityLabel: string;
  contestMetric?: StickerBookEntry['sticker']['metric'];
};

export type BookSection = {
  id: BookSectionId;
  title: string;
  meta: string;
  tiles: BookTile[];
};

const LEVEL_NAME = ['', BOOK_COPY.bronze, BOOK_COPY.silver, BOOK_COPY.gold] as const;

export function bookSummary(
  book: StickersBookOutput,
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
  book: StickersBookOutput,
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
    groupSection('firsts', BOOK_COPY.firsts, book.slots, newestId, currentMonth),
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
  group: StickerBookEntry['sticker']['group'],
  title: string,
  slots: readonly StickerBookSlot[],
  newestId: string | null,
  currentMonth: string,
): BookSection {
  const entries = slots.filter(
    (slot): slot is StickerBookEntry => slot.hidden === false && slot.sticker.group === group,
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

function hiddenSection(slots: readonly StickerBookSlot[], newestId: string | null): BookSection {
  const tiles: BookTile[] = [];
  let earned = 0;
  let total = 0;

  slots.forEach((slot, index) => {
    if (slot.hidden) {
      total += 1;
      tiles.push(hiddenTile(slot.shape, `hidden-${index}`));
      return;
    }

    if (slot.sticker.group !== 'hidden') {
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
  slot: StickerBookSlot,
  newestId: string | null,
  key: string,
  currentMonth: string,
): BookTile {
  if (slot.hidden) {
    return hiddenTile(slot.shape, key);
  }

  const earned = slot.earnedAt !== null;
  const gone = isGone(slot, currentMonth);
  const state: StickerState = earned ? 'earned' : 'locked';

  return {
    key,
    stickerId: slot.sticker.id,
    name: slot.sticker.name,
    stateLine: stateLineFor(slot, gone),
    state,
    level: asLevel(slot.level),
    shape: slot.sticker.shape,
    visual: slot.sticker,
    progress: progressFraction(slot, earned, gone),
    isNew: earned && slot.sticker.id === newestId,
    accessibilityLabel: accessibilityFor(slot),
    contestMetric: slot.sticker.metric ?? undefined,
  };
}

function hiddenTile(shape: BookTile['shape'], key: string): BookTile {
  return {
    key,
    stickerId: null,
    name: '',
    stateLine: BOOK_COPY.keepPlaying,
    state: 'hidden',
    level: 0,
    shape,
    visual: null,
    progress: null,
    isNew: false,
    accessibilityLabel: BOOK_COPY.hiddenLabel,
  };
}

function stateLineFor(slot: StickerBookEntry, gone: boolean): string {
  if (gone) {
    return BOOK_COPY.gone;
  }

  if (slot.sticker.kind === 'repeatable' && slot.earnedAt) {
    return BOOK_COPY.times(Math.max(slot.count, 1));
  }

  if (slot.earnedAt && slot.sticker.kind === 'ladder') {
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

function formattedOfNext(slot: StickerBookEntry): string {
  const best = slot.progress?.best ?? 0;
  const next = slot.progress?.next ?? 0;
  const unit = slot.sticker.levels?.unit;
  if (unit === 'seconds' || unit === 'metres') {
    return `${formatProgressValue(best, unit)} of ${formatProgressValue(next, unit)}`;
  }

  return BOOK_COPY.ofNext(best, next);
}

function progressFraction(slot: StickerBookEntry, earned: boolean, gone: boolean): number | null {
  if (gone || !slot.progress?.next) {
    return null;
  }

  if (earned && slot.sticker.kind !== 'ladder') {
    return null;
  }

  if (slot.sticker.kind === 'ladder' && slot.level >= 3) {
    return null;
  }

  return Math.min(1, slot.progress.best / slot.progress.next);
}

function accessibilityFor(slot: StickerBookEntry): string {
  if (!slot.earnedAt) {
    if (slot.progress?.next != null) {
      return `${slot.sticker.name}, not yet, ${slot.progress.best} of ${slot.progress.next}`;
    }

    return `${slot.sticker.name}, not yet`;
  }

  const level =
    slot.sticker.kind === 'ladder' ? `, ${LEVEL_NAME[asLevel(slot.level)]?.toLowerCase()}` : '';
  return `${slot.sticker.name}${level}, earned ${formatLongDay(slot.earnedAt)}`;
}

function newestEarnedId(slots: readonly StickerBookSlot[]): string | null {
  let newest: { id: string; at: string } | null = null;

  for (const slot of slots) {
    if (slot.hidden || !slot.earnedAt) {
      continue;
    }

    if (!newest || slot.earnedAt > newest.at) {
      newest = { id: slot.sticker.id, at: slot.earnedAt };
    }
  }

  return newest?.id ?? null;
}

function limitedSlots(
  slots: readonly StickerBookSlot[],
  match: (month: string) => boolean,
): StickerBookEntry[] {
  return slots.filter((slot): slot is StickerBookEntry => {
    if (slot.hidden || slot.sticker.group !== 'limited' || !slot.sticker.month) {
      return false;
    }

    return match(slot.sticker.month);
  });
}

function earnedCount(slots: readonly StickerBookEntry[]): number {
  return slots.filter((slot) => slot.earnedAt !== null).length;
}

function isGone(slot: StickerBookEntry, currentMonth: string): boolean {
  return (
    slot.sticker.kind === 'limited' &&
    slot.earnedAt === null &&
    Boolean(slot.sticker.month && slot.sticker.month < currentMonth)
  );
}

function asLevel(level: number): StickerLevel {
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
