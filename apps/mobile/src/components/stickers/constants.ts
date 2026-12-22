import { HANDOVER } from './handover-track';

/** Book grid sticker, in points. */
export const STICKER_BOOK_SIZE = 92;

/** Sticker on the announcement and detail card, in points. */
export const STICKER_CARD_SIZE = 178;

export const STICKER_DIE_CUT_STROKE = 9;
export const STICKER_RIM_STROKE = 3.6;
export const STICKER_RIM_SCALE = 0.965;
export const STICKER_STITCH_STROKE = 1;
export const STICKER_STITCH_SCALE = 0.86;
export const STICKER_STITCH_DASH = [2.6, 2.2] as const;
export const STICKER_STITCH_COLOR = 'rgba(255,255,255,0.7)';

export const STICKER_HIDDEN_STROKE = 2.4;
export const STICKER_HIDDEN_DASH = [4, 4] as const;
export const STICKER_HIDDEN_MARK_SIZE = 34;
export const STICKER_HIDDEN_MARK_Y = 64;

/** Hidden slot fill from the book preview, night and day. */
export const STICKER_HIDDEN_SLOT = {
  dark: '#141C2E',
  light: '#FFFFFF',
} as const;

export const STICKER_SHADOW_DX = 1;
export const STICKER_SHADOW_DY = 2;
export const STICKER_SHADOW_BLUR = 1.6;
export const STICKER_SHADOW_OPACITY = 0.28;
export const STICKER_LOCKED_SHADOW_OPACITY = 0.12;

export const STICKER_LOCKED_ART_OPACITY = 0.35;

export const STICKER_SHINE_EVERY_MS = HANDOVER.shineEveryMs;
/** The band is on screen for this long, then waits out the rest of the cycle. */
export const STICKER_SHINE_SWEEP_MS = 900;
export const STICKER_SHINE_START_X = -60;
export const STICKER_SHINE_TRAVEL = 190;
export const STICKER_SHINE_WIDTH = 26;
export const STICKER_SHINE_Y = -20;
export const STICKER_SHINE_HEIGHT = 150;
export const STICKER_SHINE_OPACITY = 0.5;
export const STICKER_SHINE_SKEW = 'skewX(-18)';
