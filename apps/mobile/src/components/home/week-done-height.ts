import { spacing } from '@product/brand';
import { DECK_BUTTON_HEIGHT } from '@/components/deck';
import { DAY_TILE_LABEL_LINE_HEIGHT, DAY_TILE_METRICS } from '@/components/streak/day-tile-metrics';
import { WEEK_DONE_LAYOUT as layout } from './constants/week-done-layout';

/** `StyleSheet.hairlineWidth` is at most one point. */
const MAX_HAIRLINE_HEIGHT = 1;

/**
 * The tallest the week-done card's content gets at the default text size, with
 * the card's own padding: every row shown and tomorrow's tip on two lines.
 */
export function weekDoneContentHeight(): number {
  const { tileHeight, labelGap } = DAY_TILE_METRICS.compact;

  const head =
    layout.eyebrowLineHeight +
    layout.titleMarginTop +
    layout.titleLineHeight +
    layout.streakMarginTop +
    layout.streakLineHeight;
  const tiles = layout.tilesMarginTop + tileHeight + labelGap + DAY_TILE_LABEL_LINE_HEIGHT;
  const earned =
    layout.earnedPaddingTop +
    layout.earnedTilePaddingVertical * 2 +
    layout.earnedValueLineHeight +
    layout.earnedLabelLineHeight;
  const tomorrow =
    layout.tomorrowMarginTop +
    MAX_HAIRLINE_HEIGHT +
    layout.tomorrowPaddingTop +
    layout.tomorrowLabelLineHeight +
    layout.tomorrowTextMarginTop +
    layout.tomorrowTextLineHeight * layout.tomorrowTextMaxLines;
  const footer = layout.footerMarginTop + DECK_BUTTON_HEIGHT;

  return spacing.lg * 2 + head + tiles + earned + tomorrow + footer;
}
