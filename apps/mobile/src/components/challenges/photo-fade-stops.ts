/** How far up the card the fade reaches, as a share of the card's height. */
const FADE_TOP = 0.64;
/** Below this height the fade holds its full strength. */
const FADE_SOLID = 0.08;
/** Full strength. A little under 1, so the photo still shows behind the type. */
const FADE_MAX_OPACITY = 0.93;
const FADE_STEPS = 16;

export interface PhotoFadeStop {
  /** 0 is the top of the card, 1 the foot. */
  offset: number;
  opacity: number;
}

/**
 * The curve levels off at both ends, so the fade shows neither a line where it
 * starts nor one where it stops getting darker.
 */
function ease(progress: number): number {
  const smoothstep = progress ** 2 * (3 - 2 * progress);
  const smootherstep = progress ** 3 * (progress * (6 * progress - 15) + 10);
  return (smoothstep + smootherstep) / 2;
}

/** Gradient stops from the top of the fade down to the foot of the card. */
export const PHOTO_FADE_STOPS: PhotoFadeStop[] = Array.from(
  { length: FADE_STEPS + 1 },
  (_, index) => {
    const fromFoot = FADE_TOP * (1 - index / FADE_STEPS);
    const progress = Math.min(1, (FADE_TOP - fromFoot) / (FADE_TOP - FADE_SOLID));
    return { offset: 1 - fromFoot, opacity: ease(progress) * FADE_MAX_OPACITY };
  },
);
