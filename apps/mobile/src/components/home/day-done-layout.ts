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

/** Week-met packs tiles, rank and a two-line tip into the same 430pt card. */
export const WEEK_DONE_TITLE_MARGIN_TOP = 8;
export const WEEK_DONE_TITLE_LINE = 44;
export const WEEK_DONE_SUB_MARGIN_TOP = 4;
export const WEEK_DONE_TILES_MARGIN_TOP = 8;
export const WEEK_DONE_TILE_HEIGHT = 44;
export const WEEK_DONE_TILE_LABEL_GAP = 4;
export const WEEK_DONE_EARNED_PADDING_TOP = 4;
export const WEEK_DONE_EARNED_TILE_PADDING_V = 8;
export const WEEK_DONE_TOMORROW_MARGIN_TOP = 6;
export const WEEK_DONE_TOMORROW_PADDING_TOP = 6;
export const WEEK_DONE_TOMORROW_TEXT_MARGIN_TOP = 4;
export const WEEK_DONE_ACTION_MARGIN_TOP = 8;

export interface DayDoneLayoutInput {
  isWeekMet: boolean;
  hasTomorrowTip: boolean;
  tomorrowLines?: 1 | 2;
}

function footerHeight(isWeekMet: boolean): number {
  const actionMargin = isWeekMet ? WEEK_DONE_ACTION_MARGIN_TOP : DAY_DONE_ACTION_MARGIN_TOP;
  return actionMargin + DAY_DONE_BUTTON_HEIGHT;
}

/** Space left for the card body once padding and the share button are taken. */
export function dayDoneBodyHeight(isWeekMet: boolean): number {
  return DECK_CARD_HEIGHT - DAY_DONE_CARD_PADDING * 2 - footerHeight(isWeekMet);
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
  const paddingTop = isWeekMet ? WEEK_DONE_EARNED_PADDING_TOP : DAY_DONE_EARNED_PADDING_TOP;
  const tilePadding = isWeekMet ? WEEK_DONE_EARNED_TILE_PADDING_V : DAY_DONE_EARNED_TILE_PADDING_V;
  return (
    paddingTop +
    tilePadding * 2 +
    DAY_DONE_EARNED_VALUE_LINE +
    DAY_DONE_EARNED_LABEL_MARGIN_TOP +
    DAY_DONE_EARNED_LABEL_LINE
  );
}

function tomorrowHeight(isWeekMet: boolean, lines: 1 | 2): number {
  const marginTop = isWeekMet ? WEEK_DONE_TOMORROW_MARGIN_TOP : DAY_DONE_TOMORROW_MARGIN_TOP;
  const paddingTop = isWeekMet ? WEEK_DONE_TOMORROW_PADDING_TOP : DAY_DONE_TOMORROW_PADDING_TOP;
  const textMargin = isWeekMet
    ? WEEK_DONE_TOMORROW_TEXT_MARGIN_TOP
    : DAY_DONE_TOMORROW_TEXT_MARGIN_TOP;
  return (
    marginTop +
    paddingTop +
    DAY_DONE_TOMORROW_HAIRLINE +
    DAY_DONE_TOMORROW_LABEL_LINE +
    textMargin +
    DAY_DONE_TOMORROW_TEXT_LINE * lines
  );
}

/** Worst-case stack: rank, and a two-line tip when tomorrow is present. */
export function dayDoneContentHeight({
  isWeekMet,
  hasTomorrowTip,
  tomorrowLines = 2,
}: DayDoneLayoutInput): number {
  return (
    headHeight(isWeekMet) +
    earnedHeight(isWeekMet) +
    (hasTomorrowTip ? tomorrowHeight(isWeekMet, tomorrowLines) : 0)
  );
}

export function dayDoneContentFits(input: DayDoneLayoutInput): boolean {
  return dayDoneContentHeight(input) <= dayDoneBodyHeight(input.isWeekMet);
}
