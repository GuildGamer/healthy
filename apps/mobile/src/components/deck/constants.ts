import { duration } from '@product/brand';

/** A dealt card: tall enough for a title, a numeral, a proof line and its action. */
export const DECK_CARD_HEIGHT = 430;
/** The deck's own corner, rounder than any control on it. */
export const DECK_CARD_RADIUS = 30;
/** A single card lying on a page, such as this week on You: a step less round than a dealt one. */
export const DECK_PAGE_CARD_RADIUS = 26;
/** How far the next card's edge shows above the top one. */
export const DECK_PEEK_OFFSET = 18;
/** How far each side the next card is tucked in. */
export const DECK_PEEK_INSET = 12;
export const DECK_BUTTON_HEIGHT = 54;
export const DECK_NUMERAL_SIZE = 92;
export const DECK_TONE_RAIL_HEIGHT = 6;
export const DECK_SHEET_TITLE_SIZE = 26;
/** A reading's digits on a sheet: big, as the monitor shows them. */
export const DECK_READING_SIZE = 72;
/** The time on a walk, readable at arm's length. */
export const DECK_SESSION_NUMERAL_SIZE = 120;
/** A rep count, readable from the floor. */
export const DECK_REP_COUNT_SIZE = 170;
/** How long a done side stays before the deck moves on, when there is nothing to share. */
export const DECK_DONE_FACE_MS = duration.doneFace;
export const DECK_FLIP_MS = duration.fill;
