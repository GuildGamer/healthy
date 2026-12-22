import { darkDeckCards } from '@product/brand';
import type { MatchMetric, StickerTone } from '@product/contract';
import { DECK_KIND_BY_METRIC } from '@/components/deck';

/**
 * Stickers are physical things, so they keep the night activity tones in both
 * modes. Amber is the streak tone, for stickers that are not one activity.
 * Contest honors take the contest activity's night tone.
 */
export function stickerFill(tone: StickerTone, contestMetric?: MatchMetric): string {
  if (tone === 'amber') {
    return darkDeckCards.streakTone;
  }

  if (tone === 'strength') {
    return darkDeckCards.tones.strength;
  }

  if (tone === 'walk') {
    return darkDeckCards.tones.walk;
  }

  return contestActivityFill(contestMetric);
}

function contestActivityFill(contestMetric: MatchMetric | undefined): string {
  if (!contestMetric) {
    throw new Error('A contest sticker needs the contest activity to pick its tone');
  }

  const kind = DECK_KIND_BY_METRIC[contestMetric];
  if (!kind) {
    throw new Error(`No sticker tone for contest activity ${contestMetric}`);
  }

  return darkDeckCards.tones[kind];
}
