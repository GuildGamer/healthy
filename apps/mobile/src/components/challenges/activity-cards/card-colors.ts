import type { ActivityCardMoment } from './card-content';

/** The three cards a finish can go out as, in the order they are offered. */
export const ACTIVITY_CARD_KINDS = ['ticket', 'stickers', 'frontPage'] as const;
export type ActivityCardKind = (typeof ACTIVITY_CARD_KINDS)[number];

/** Card ink. Cards look the same whoever makes them, so nothing follows the theme. */
export const CARD_INK = '#0B1220';
export const CARD_CREAM = '#FFF9EC';
/** The hard little shadow under every sticker. */
export const CARD_SHADOW_OPACITY = 0.26;

export type CardColour = {
  name: string;
  /** What the swatch shows. Two colours for a sticker pair. */
  swatch: readonly [string] | readonly [string, string];
  /** The page behind a ticket or stickers, the number block of a front page. */
  page: string;
  number: string;
  burst: string;
};

const solid = (name: string, page: string): CardColour => ({
  name,
  swatch: [page],
  page,
  number: CARD_INK,
  burst: page,
});

const pair = (name: string, page: string, number: string, burst: string): CardColour => ({
  name,
  swatch: [page, number],
  page,
  number,
  burst,
});

const MINT = '#3DDC97';
const PINK = '#F27DB0';
const VIOLET = '#6B4FD8';
const TEAL = '#4EC3D0';
const YELLOW = '#FFD23F';
const RED = '#E4422F';

export const CARD_COLOURS: Record<ActivityCardKind, readonly CardColour[]> = {
  ticket: [
    solid('Mint', MINT),
    solid('Pink', PINK),
    solid('Violet', VIOLET),
    solid('Teal', TEAL),
    solid('Yellow', YELLOW),
    solid('Red', RED),
  ],
  stickers: [
    pair('Pink and violet', PINK, VIOLET, MINT),
    pair('Teal and red', TEAL, RED, YELLOW),
    pair('Violet and mint', VIOLET, MINT, YELLOW),
    pair('Yellow and red', YELLOW, RED, MINT),
    pair('Mint and violet', MINT, VIOLET, PINK),
    pair('Red and yellow', RED, YELLOW, TEAL),
  ],
  frontPage: [
    solid('Black', '#14110D'),
    solid('Teal', '#0C7B88'),
    solid('Green', '#0B7A50'),
    solid('Red', '#D8371F'),
    solid('Pink', '#B02E72'),
    solid('Violet', '#4B37A6'),
  ],
};

/** Which swatch each card opens on: every activity has its own look from the start. */
const OPENS_ON: Record<ActivityCardMoment, Record<ActivityCardKind, number>> = {
  reps: { ticket: 0, stickers: 0, frontPage: 0 },
  plank: { ticket: 3, stickers: 1, frontPage: 1 },
  walk: { ticket: 2, stickers: 2, frontPage: 2 },
  newBest: { ticket: 5, stickers: 3, frontPage: 3 },
  gym: { ticket: 1, stickers: 4, frontPage: 4 },
  day: { ticket: 4, stickers: 5, frontPage: 5 },
  recap: { ticket: 1, stickers: 4, frontPage: 4 },
  other: { ticket: 4, stickers: 1, frontPage: 5 },
};

export function openingColours(moment: ActivityCardMoment): Record<ActivityCardKind, number> {
  return OPENS_ON[moment];
}

export function cardColour(kind: ActivityCardKind, index: number): CardColour {
  const colours = CARD_COLOURS[kind];
  return colours[index] ?? colours[0]!;
}
