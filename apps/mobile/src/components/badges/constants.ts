import { HANDOVER } from './handover-track';

/** Book grid badge, in points. Matches the collection preview. */
export const BADGE_BOOK_SIZE = 92;

/** Badge on the announcement and detail card, in points. */
export const BADGE_CARD_SIZE = 178;

/** Centred badge on the new detail sheet. */
export const BADGE_SHEET_SIZE = 272;

export const BADGE_DIE_CUT_STROKE = 9;
export const BADGE_RIM_STROKE = 3.6;
export const BADGE_RIM_SCALE = 0.965;
export const BADGE_STITCH_STROKE = 1;
export const BADGE_STITCH_SCALE = 0.86;
export const BADGE_STITCH_DASH = [2.6, 2.2] as const;
export const BADGE_STITCH_COLOR = 'rgba(255,255,255,0.7)';

export const BADGE_HIDDEN_STROKE = 2.4;
export const BADGE_HIDDEN_DASH = [4, 4] as const;
export const BADGE_HIDDEN_MARK_SIZE = 34;
export const BADGE_HIDDEN_MARK_Y = 64;

/** Hidden slot fill from the book preview, night and day. */
export const BADGE_HIDDEN_SLOT = {
  dark: '#141C2E',
  light: '#FFFFFF',
} as const;

/**
 * Day sheet colours. The page is not white, or the silver rim disappears.
 * Close, pill, and quiet buttons sit on white.
 */
export const BADGE_SHEET_DAY = {
  background: '#E9EDF2',
  raised: '#FFFFFF',
  muted: '#566070',
} as const;

export const BADGE_SHEET_CLOSE = 44;
export const BADGE_SHEET_BUTTON = 54;
export const BADGE_SHEET_SIDE = 22;
export const BADGE_SHEET_FOOT = 30;
export const BADGE_SHEET_NAME_HEIGHT = 20;

export const BADGE_SHADOW_DX = 1;
export const BADGE_SHADOW_DY = 2;
export const BADGE_SHADOW_BLUR = 1.6;
export const BADGE_SHADOW_OPACITY = 0.28;
export const BADGE_LOCKED_SHADOW_OPACITY = 0.12;

export const BADGE_LOCKED_ART_OPACITY = 0.35;

export const BADGE_SHINE_EVERY_MS = HANDOVER.shineEveryMs;
/** The band is on screen for this long, then waits out the rest of the cycle. */
export const BADGE_SHINE_SWEEP_MS = 900;
export const BADGE_SHINE_START_X = -60;
export const BADGE_SHINE_TRAVEL = 190;
export const BADGE_SHINE_WIDTH = 26;
export const BADGE_SHINE_Y = -20;
export const BADGE_SHINE_HEIGHT = 150;
export const BADGE_SHINE_OPACITY = 0.5;
export const BADGE_SHINE_SKEW = 'skewX(-18)';
