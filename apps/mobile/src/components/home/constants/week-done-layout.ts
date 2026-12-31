import { lineHeight, spacing } from '@product/brand';

/**
 * The week-done card holds a row of day tiles on top of everything the ordinary
 * day-done card holds, in the same fixed height. The card's styles and
 * `weekDoneContentHeight` both read these, so the height check cannot drift
 * from what is drawn.
 */
export const WEEK_DONE_LAYOUT = {
  eyebrowLineHeight: lineHeight.sm,
  titleMarginTop: spacing.sm,
  titleFontSize: 36,
  titleLineHeight: 38,
  streakMarginTop: spacing.xs,
  streakLineHeight: lineHeight.row,
  tilesMarginTop: 10,
  earnedPaddingTop: 10,
  earnedTilePaddingVertical: spacing.sm,
  earnedValueLineHeight: lineHeight.sheetTitle,
  earnedLabelLineHeight: lineHeight.xs,
  tomorrowMarginTop: 10,
  tomorrowPaddingTop: spacing.sm,
  tomorrowLabelLineHeight: lineHeight.xs,
  tomorrowTextMarginTop: 2,
  tomorrowTextLineHeight: lineHeight.row,
  tomorrowTextMaxLines: 2,
  footerMarginTop: 10,
} as const;
