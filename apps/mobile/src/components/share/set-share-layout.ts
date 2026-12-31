import { spacing } from '@product/brand';
import {
  ACTIVITY_CARD_KINDS,
  type ActivityCardKind,
} from '@/components/challenges/activity-cards/card-colors';
import { SHARE_POSTER_HEIGHT, SHARE_POSTER_WIDTH } from '@/components/challenges/share-poster-size';

/** What you can send from a set: your own clip or selfie if there is one, then the cards. */
export type SetSharePage = 'video' | 'photo' | ActivityCardKind;

/** 4:5 — the one card shape every share uses, colour or selfie. */
export const SHARE_CARD_ASPECT = SHARE_POSTER_WIDTH / SHARE_POSTER_HEIGHT;

/** Space kept either side of a card so it never touches the screen edge. */
export const SHARE_PAGE_MARGIN = spacing.lg;

const VIDEO_ASPECT = 9 / 16;
/** How much of the screen the card in front takes; the rest shows its neighbours. */
const CARD_SHARE_OF_WIDTH = 276 / 390;
const MAX_CARD_WIDTH = 420;

export const SHARE_CARD_GAP = 14;
export const SHARE_NAMES_GAP = 13;
export const SHARE_NAMES_HEIGHT = 44;
export const SHARE_COLOURS_GAP = 16;
export const SHARE_COLOURS_HEIGHT = 48;
const BANDS_HEIGHT =
  SHARE_NAMES_GAP + SHARE_NAMES_HEIGHT + SHARE_COLOURS_GAP + SHARE_COLOURS_HEIGHT;

/** The colour row is invisible until a card is this far into view, then fades in. */
const SWATCH_FADE_START = 0.5;

/** Your own footage first, since you just made it. The ticket always leads the cards. */
export function sharePages(input: { hasClip: boolean; hasPhoto: boolean }): SetSharePage[] {
  if (input.hasClip) {
    return ['video', ...ACTIVITY_CARD_KINDS];
  }
  return input.hasPhoto ? ['photo', ...ACTIVITY_CARD_KINDS] : [...ACTIVITY_CARD_KINDS];
}

export function isCardPage(page: SetSharePage): page is ActivityCardKind {
  return page !== 'video' && page !== 'photo';
}

/** Largest box of the given aspect that fits inside the measured media slot. */
export function fitPortraitMedia(
  maxWidth: number,
  maxHeight: number,
  aspect: number,
): { width: number; height: number } {
  if (maxWidth <= 0 || maxHeight <= 0 || aspect <= 0) {
    return { width: 0, height: 0 };
  }
  const heightFromWidth = maxWidth / aspect;
  if (heightFromWidth <= maxHeight) {
    return { width: maxWidth, height: heightFromWidth };
  }
  return { width: maxHeight * aspect, height: maxHeight };
}

/** The card at its largest inside a slot that already has its side margins. */
export function fitShareCard(
  slotWidth: number,
  slotHeight: number,
): { width: number; height: number } {
  return fitPortraitMedia(slotWidth, slotHeight, SHARE_CARD_ASPECT);
}

export type SharePagerLayout = {
  card: { width: number; height: number };
  video: { width: number; height: number };
  /** Height of the row the pages stand in. */
  stageHeight: number;
};

/**
 * Sizes for the whole pager. Until the room is measured the card takes its
 * full width, so it is never missing.
 */
export function sharePagerLayout(input: {
  windowWidth: number;
  roomHeight: number;
  hasClip: boolean;
}): SharePagerLayout {
  const widest = Math.min(input.windowWidth * CARD_SHARE_OF_WIDTH, MAX_CARD_WIDTH);
  const tallest =
    input.roomHeight > 0 ? Math.max(input.roomHeight - BANDS_HEIGHT, 0) : widest / VIDEO_ASPECT;
  const card = fitShareCard(widest, tallest);
  const video = fitPortraitMedia(widest, tallest, VIDEO_ASPECT);
  return { card, video, stageHeight: input.hasClip ? video.height : card.height };
}

/**
 * Scroll offsets between which the colour row fades from 0 to 1: from halfway
 * through the swipe towards the first card, to that card settling in place.
 */
export function swatchFadeRange(firstCardIndex: number, step: number): [number, number] {
  const previousPageOffset = (firstCardIndex - 1) * step;
  return [previousPageOffset + step * SWATCH_FADE_START, firstCardIndex * step];
}
