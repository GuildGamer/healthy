import { darkDeckCards } from '@product/brand';
import type { StickerTone } from './types';

/**
 * Stickers are physical things, so they keep the night activity tones in both
 * modes. Amber is the streak tone, for stickers that are not one activity.
 */
export const STICKER_TONES: Record<StickerTone, string> = {
  amber: darkDeckCards.streakTone,
  bloodPressure: darkDeckCards.tones.bloodPressure,
  walk: darkDeckCards.tones.walk,
  water: darkDeckCards.tones.water,
  strength: darkDeckCards.tones.strength,
  gym: darkDeckCards.tones.gym,
  mobility: darkDeckCards.tones.mobility,
};

export function stickerFill(tone: StickerTone): string {
  return STICKER_TONES[tone];
}
