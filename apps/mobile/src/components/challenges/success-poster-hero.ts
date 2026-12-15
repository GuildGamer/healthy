import type { SharePoster } from './types/share-poster';

/** Counted poster kinds whose hero value can animate from zero. */
export function posterHeroNumber(poster: SharePoster): number | null {
  if (poster.kind === 'strength' || poster.kind === 'walk' || poster.kind === 'water') {
    const parsed = Number.parseInt(poster.value, 10);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return parsed;
    }
  }

  return null;
}