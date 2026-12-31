import { lineHeight, radii, spacing } from '@product/brand';

export const DAY_TILE_GLYPH_SIZE = 25;

export type DayTilesDensity = 'regular' | 'compact';

type DayTileMetrics = {
  tileHeight: number;
  tileRadius: number;
  labelGap: number;
};

/** `compact` is for a fixed-height card, where the tiles share the space with other rows. */
export const DAY_TILE_METRICS: Record<DayTilesDensity, DayTileMetrics> = {
  regular: { tileHeight: 84, tileRadius: radii.xl, labelGap: spacing.sm },
  compact: { tileHeight: 40, tileRadius: radii.md, labelGap: spacing.xs },
};

export const DAY_TILE_LABEL_LINE_HEIGHT = lineHeight.meta;
