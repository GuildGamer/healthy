import { BEAT_MS } from '@product/brand';

/** From the podium to your own block. */
export const ZOOM_MS = Math.round(BEAT_MS * 2);
/** Past the podium and down the board first, when you finished lower. */
export const SCROLL_MS = Math.round(BEAT_MS * 3);

/** Leaves together, lands softly: the whole stage moves as one. */
export const MOVE_CURVE = [0.6, 0, 0.2, 1] as const;

export const PODIUM_PLACES = 3;
export const RESULT_GUTTER = 20;
export const DOCK_BUTTON_SIZE = 54;
export const NAV_HEIGHT = 40;
/** The big type on this page has its own room, so it grows only a little. */
export const MAX_TITLE_SCALE = 1.1;
export const MAX_TEXT_SCALE = 1.2;
