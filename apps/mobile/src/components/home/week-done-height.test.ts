import { DECK_CARD_HEIGHT } from '@/components/deck';
import { DAY_TILE_GLYPH_SIZE, DAY_TILE_METRICS } from '@/components/streak/day-tile-metrics';
import { weekDoneContentHeight } from './week-done-height';

describe('weekDoneContentHeight', () => {
  it('fits the dealt card with every row shown and a two-line tip', () => {
    expect(weekDoneContentHeight()).toBeLessThanOrEqual(DECK_CARD_HEIGHT);
  });

  it('leaves the check room inside a compact tile', () => {
    expect(DAY_TILE_METRICS.compact.tileHeight).toBeGreaterThanOrEqual(DAY_TILE_GLYPH_SIZE + 12);
  });
});
