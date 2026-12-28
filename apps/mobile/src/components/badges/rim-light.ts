/**
 * "Catch the light": the timing of the badge rim when the next metal lands.
 * Everything here is pure, so the motion can be tested without a screen.
 * Times are milliseconds from the moment the metal stops, unless they say so.
 */

/** The row settles first, then the metal runs. */
export const RIM_SETTLE_MS = 420;
/** The new metal runs from the top corner to its place. */
export const RIM_RUN_MS = 1100;
/** The clock for the landing starts a little early, for the bump. */
export const RIM_LANDING_LEAD_MS = 90;
export const RIM_LANDING_MS = 1400;
/** After the first sweep, the light comes back softly on this beat. */
export const RIM_IDLE_EVERY_MS = 3750;

const BUMP_PEAK_MS = 70;
const BUMP_END_MS = 380;
const BUMP_SCALE = 0.03;

const FLASH_AT_MS = -40;
const FLASH_RISE_MS = 130;
const FLASH_STAR_MS = 560;
const FLASH_GLOW_MS = 700;

const SWEEP_AT_MS = 260;
const SWEEP_MS = 950;
const SWEEP_FROM = -75;
const SWEEP_TO = 140;

const IDLE_FLASH_AT_MS = 560;
const IDLE_FLASH_SCALE = 0.6;

export const RIM_IDLE_DELAY_MS = RIM_SETTLE_MS + RIM_RUN_MS + SWEEP_AT_MS + RIM_IDLE_EVERY_MS;

export type RimFlash = {
  starOpacity: number;
  starScale: number;
  starTurn: number;
  glowOpacity: number;
  glowScale: number;
};

function easeOut(share: number): number {
  'worklet';

  return 1 - (1 - share) * (1 - share);
}

function easeInOut(share: number): number {
  'worklet';

  return share < 0.5 ? 2 * share * share : 1 - 2 * (1 - share) * (1 - share);
}

function flashAt(elapsed: number, size: number): RimFlash {
  'worklet';

  if (elapsed <= 0 || elapsed >= FLASH_GLOW_MS) {
    return { starOpacity: 0, starScale: 0.05, starTurn: 0, glowOpacity: 0, glowScale: 0.2 };
  }

  if (elapsed < FLASH_RISE_MS) {
    const rise = easeOut(elapsed / FLASH_RISE_MS);
    return {
      starOpacity: rise,
      starScale: 0.1 + (size - 0.1) * rise,
      starTurn: -20 + 24 * rise,
      glowOpacity: rise,
      glowScale: 0.2 + (size - 0.2) * rise,
    };
  }

  const starFall = easeInOut(
    Math.min(1, (elapsed - FLASH_RISE_MS) / (FLASH_STAR_MS - FLASH_RISE_MS)),
  );
  const glowFall = easeOut((elapsed - FLASH_RISE_MS) / (FLASH_GLOW_MS - FLASH_RISE_MS));
  return {
    starOpacity: 1 - starFall,
    starScale: size - (size - 0.05) * starFall,
    starTurn: 4 + 38 * starFall,
    glowOpacity: 1 - glowFall,
    glowScale: size * (1 + 0.35 * glowFall),
  };
}

/** The whole badge takes a small knock as the metal lands. */
export function rimBump(sinceLanding: number): number {
  'worklet';

  if (sinceLanding <= -RIM_LANDING_LEAD_MS || sinceLanding >= BUMP_END_MS) {
    return 1;
  }

  const rising = sinceLanding < BUMP_PEAK_MS;
  const share = rising
    ? (sinceLanding + RIM_LANDING_LEAD_MS) / (BUMP_PEAK_MS + RIM_LANDING_LEAD_MS)
    : (BUMP_END_MS - sinceLanding) / (BUMP_END_MS - BUMP_PEAK_MS);
  return 1 + BUMP_SCALE * (rising ? easeOut(share) : easeInOut(share));
}

/** The flash when the metal lands. */
export function rimLandingFlash(sinceLanding: number): RimFlash {
  'worklet';

  return flashAt(sinceLanding - FLASH_AT_MS, 1);
}

/** The smaller glint that follows each later sweep. */
export function rimIdleFlash(sinceSweep: number): RimFlash {
  'worklet';

  return flashAt(sinceSweep - IDLE_FLASH_AT_MS, IDLE_FLASH_SCALE);
}

/** How far along the band of light is, in badge units. Null when it is off the badge. */
export function rimSweep(sinceStart: number): number | null {
  'worklet';

  if (sinceStart <= 0 || sinceStart >= SWEEP_MS) {
    return null;
  }

  return SWEEP_FROM + (SWEEP_TO - SWEEP_FROM) * easeInOut(sinceStart / SWEEP_MS);
}

/** The first sweep, once the flash has had its moment. */
export function rimLandingSweep(sinceLanding: number): number | null {
  'worklet';

  return rimSweep(sinceLanding - SWEEP_AT_MS);
}
