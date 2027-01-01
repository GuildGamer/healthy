import { lineHeight, spacing } from '@product/brand';
import { DECK_CARD_HEIGHT } from '@/components/deck';

/** Matches `DeckButton`; the share action sits in the card footer. */
export const DAY_DONE_BUTTON_HEIGHT = 54;

/** Clinic white and night both pad the dealt card with `spacing.lg`. */
export const DAY_DONE_CARD_PADDING = spacing.lg;

export const DAY_DONE_EYEBROW_HEIGHT = lineHeight.sm;
export const DAY_DONE_TITLE_MARGIN_TOP = 12;
export const DAY_DONE_TITLE_LINE = 46;
export const DAY_DONE_SUB_MARGIN_TOP = spacing.sm;
export const DAY_DONE_SUB_LINE = lineHeight.row;
export const DAY_DONE_TILE_LABEL_LINE = lineHeight.meta;
export const DAY_DONE_EARNED_PADDING_TOP = spacing.md;
export const DAY_DONE_EARNED_TILE_PADDING_V = 12;
export const DAY_DONE_EARNED_VALUE_LINE = lineHeight.sheetTitle;
export const DAY_DONE_EARNED_LABEL_MARGIN_TOP = 2;
export const DAY_DONE_EARNED_LABEL_LINE = lineHeight.xs;
export const DAY_DONE_TOMORROW_MARGIN_TOP = spacing.md;
export const DAY_DONE_TOMORROW_PADDING_TOP = 14;
export const DAY_DONE_TOMORROW_HAIRLINE = 1;
export const DAY_DONE_TOMORROW_LABEL_LINE = lineHeight.xs;
export const DAY_DONE_TOMORROW_TEXT_MARGIN_TOP = 6;
export const DAY_DONE_TOMORROW_TEXT_LINE = 21;
export const DAY_DONE_ACTION_MARGIN_TOP = 18;

/**
 * A finished week is about its days, so the tiles are tall and there is no tip
 * for tomorrow: the card is a fixed height, and both do not fit.
 */
export const WEEK_DONE_TITLE_SIZE = 36;
export const WEEK_DONE_TITLE_MARGIN_TOP = 10;
export const WEEK_DONE_TITLE_LINE = 42;
export const WEEK_DONE_SUB_MARGIN_TOP = 6;
export const WEEK_DONE_TILES_MARGIN_TOP = 22;
export const WEEK_DONE_TILE_HEIGHT = 72;
export const WEEK_DONE_TILE_LABEL_GAP = spacing.sm;
export const WEEK_DONE_EARNED_TILE_PADDING_V = 10;
export const WEEK_DONE_EARNED_VALUE_LINE = lineHeight.lg;

export type DayDoneLayoutInput =
  | { isWeekMet: true }
  /** Lines the tip for tomorrow takes, or 0 without one. */
  | { isWeekMet: false; tomorrowLines: 0 | 1 | 2 };

/** Space left for the card body once padding and the share button are taken. */
export function dayDoneBodyHeight(): number {
  return (
    DECK_CARD_HEIGHT -
    DAY_DONE_CARD_PADDING * 2 -
    DAY_DONE_ACTION_MARGIN_TOP -
    DAY_DONE_BUTTON_HEIGHT
  );
}

function headHeight(isWeekMet: boolean): number {
  if (!isWeekMet) {
    return (
      DAY_DONE_EYEBROW_HEIGHT +
      DAY_DONE_TITLE_MARGIN_TOP +
      DAY_DONE_TITLE_LINE +
      DAY_DONE_SUB_MARGIN_TOP +
      DAY_DONE_SUB_LINE
    );
  }

  return (
    DAY_DONE_EYEBROW_HEIGHT +
    WEEK_DONE_TITLE_MARGIN_TOP +
    WEEK_DONE_TITLE_LINE +
    WEEK_DONE_SUB_MARGIN_TOP +
    DAY_DONE_SUB_LINE +
    WEEK_DONE_TILES_MARGIN_TOP +
    WEEK_DONE_TILE_HEIGHT +
    WEEK_DONE_TILE_LABEL_GAP +
    DAY_DONE_TILE_LABEL_LINE
  );
}

function earnedHeight(isWeekMet: boolean): number {
  const padding = isWeekMet ? WEEK_DONE_EARNED_TILE_PADDING_V : DAY_DONE_EARNED_TILE_PADDING_V;
  const valueLine = isWeekMet ? WEEK_DONE_EARNED_VALUE_LINE : DAY_DONE_EARNED_VALUE_LINE;
  return (
    DAY_DONE_EARNED_PADDING_TOP +
    padding * 2 +
    valueLine +
    DAY_DONE_EARNED_LABEL_MARGIN_TOP +
    DAY_DONE_EARNED_LABEL_LINE
  );
}

function tomorrowHeight(lines: 0 | 1 | 2): number {
  return lines === 0
    ? 0
    : DAY_DONE_TOMORROW_MARGIN_TOP +
        DAY_DONE_TOMORROW_PADDING_TOP +
        DAY_DONE_TOMORROW_HAIRLINE +
        DAY_DONE_TOMORROW_LABEL_LINE +
        DAY_DONE_TOMORROW_TEXT_MARGIN_TOP +
        DAY_DONE_TOMORROW_TEXT_LINE * lines;
}

/** Everything above the share button, with the rank showing. */
export function dayDoneContentHeight(input: DayDoneLayoutInput): number {
  return (
    headHeight(input.isWeekMet) +
    earnedHeight(input.isWeekMet) +
    (input.isWeekMet ? 0 : tomorrowHeight(input.tomorrowLines))
  );
}

export function dayDoneContentFits(input: DayDoneLayoutInput): boolean {
  return dayDoneContentHeight(input) <= dayDoneBodyHeight();
}
