import type { StickerShape } from './sticker-shapes';
import type { StickerArtPose } from './sticker-art';

/** Night activity tones, plus streak amber for stickers that are not one activity. */
export type StickerTone =
  | 'amber'
  | 'bloodPressure'
  | 'walk'
  | 'water'
  | 'strength'
  | 'gym'
  | 'mobility';

/** 0 is not a ladder; 1 bronze, 2 silver, 3 gold. */
export type StickerLevel = 0 | 1 | 2 | 3;

export type StickerRim = 'bronze' | 'silver' | 'gold';

export type StickerState = 'earned' | 'locked' | 'hidden';

/** The visual fields the sticker draws. Catalogue data lands in a later phase. */
export interface StickerVisual {
  shape: StickerShape;
  tone: StickerTone;
  art: StickerArtPose;
}
