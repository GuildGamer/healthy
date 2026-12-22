import { darkDeckCards } from '@product/brand';
import type { MatchMetric, StickerTone } from '@product/contract';

/**
 * Stickers are physical things, so they keep the night activity tones in both
 * modes. Amber is the streak tone, for stickers that are not one activity.
 *
 * Contest honors are amber too. They repeat across contests of different
 * activities (Champion ×4 can be push-ups, squats and walks), so the contest's
 * activity cannot be the sticker's colour: the same sticker would change colour
 * between the book, the detail page and the announcement.
 */
export function stickerFill(tone: StickerTone, _contestMetric?: MatchMetric): string {
  if (tone === 'strength') {
    return darkDeckCards.tones.strength;
  }

  if (tone === 'walk') {
    return darkDeckCards.tones.walk;
  }

  return darkDeckCards.streakTone;
}
