import type { MatchMetric, StickerArt, StickerShape, StickerTone } from '@product/contract';

/** 0 is not a ladder; 1 bronze, 2 silver, 3 gold. */
export type StickerLevel = 0 | 1 | 2 | 3;

export type StickerRim = 'bronze' | 'silver' | 'gold';

export type StickerState = 'earned' | 'locked' | 'hidden';

/** The catalogue fields the sticker draws. */
export interface StickerVisual {
  shape: StickerShape;
  tone: StickerTone;
  art: StickerArt;
}

export type { MatchMetric, StickerArt, StickerShape, StickerTone };
