/** Finger travel that moves one badge, in points. */
export const SHEET_STEP = 110;

/** A release past this share of a step goes to the next badge. */
export const SHEET_COMMIT_RATIO = 0.2;

/**
 * How far ahead a release looks, in seconds, so a flick can commit.
 * Same window the Today deck uses; the plan names a flick without a speed.
 */
export const SHEET_MOMENTUM_SECONDS = 0.2;

/** The most badges one drag can cross. */
export const SHEET_MAX_TRAVEL = 3;

/** Settles quickly, with only a hint of overshoot. */
export const SHEET_SPRING = { duration: 380, dampingRatio: 0.82 } as const;

/** The row has come to rest by now, so drawing new badges cannot make it stutter. */
export const SHEET_REST_MS = 450;

/** How much the row still gives when pulled past either end. */
const END_GIVE = 0.3;

export const SHEET_BADGE_SIZE = 272;
export const SHEET_NEIGHBOUR_GAP = 172;
export const SHEET_DRAW_RADIUS = 2;
/** Settled window wide enough that a one-step drag still has every badge within 2 of the moving middle. */
export const SHEET_DRAW_WINDOW = 3;

export type SheetBadgePose = {
  translateX: number;
  translateY: number;
  rotateDeg: number;
  scale: number;
  opacity: number;
};

/** Pose of a badge at distance `d` from the middle. 0 is centred, 1 is the next one. */
export function sheetBadgePose(distance: number, reduceMotion: boolean): SheetBadgePose {
  'worklet';

  if (reduceMotion) {
    const centred = Math.abs(distance) < 0.5;
    return {
      translateX: 0,
      translateY: 0,
      rotateDeg: 0,
      scale: centred ? 1 : 0,
      opacity: centred ? 1 : 0,
    };
  }

  const along = Math.min(Math.abs(distance), 1);
  const tilt = Math.max(-1, Math.min(1, distance));
  return {
    translateX: distance * SHEET_NEIGHBOUR_GAP,
    translateY: along * 14,
    rotateDeg: tilt * 8,
    scale: 1 - along * 0.62,
    opacity: 1 - along * 0.45,
  };
}

/** Where the row rests with this badge in the middle, in points. */
export function sheetRestOffset(index: number): number {
  'worklet';

  return index * SHEET_STEP;
}

/** Distance of a badge from the middle, in badges, for a row scrolled to `offset`. */
export function sheetDistance(index: number, offset: number): number {
  'worklet';

  return index - offset / SHEET_STEP;
}

/** The row under the finger. Follows freely, and drags its feet past either end. */
export function sheetDragOffset(offset: number, count: number): number {
  'worklet';

  const last = sheetRestOffset(Math.max(0, count - 1));
  if (offset < 0) {
    return offset * END_GIVE;
  }

  return offset > last ? last + (offset - last) * END_GIVE : offset;
}

/** How present the next metal is: full in the middle, gone before a badge is a neighbour. */
export function sheetMetalOpacity(distance: number): number {
  'worklet';

  return Math.max(0, 1 - Math.abs(distance) / 0.8);
}

/**
 * The badge the drawn window sits around. It stays put for a one-badge swipe,
 * so nothing new is drawn while the row moves, and jumps only when staying
 * would leave the next badge missing.
 */
export function sheetDrawCentre(drawn: number, index: number): number {
  return Math.abs(index - drawn) >= SHEET_DRAW_RADIUS ? index : drawn;
}

export function sheetVisibleIndexes(centre: number, count: number): number[] {
  const indexes: number[] = [];
  for (let index = 0; index < count; index += 1) {
    if (Math.abs(index - centre) <= SHEET_DRAW_WINDOW) {
      indexes.push(index);
    }
  }

  return indexes;
}

/**
 * Where a release lands: as many badges as the finger crossed, plus one more
 * past a fifth of a step or on a flick. Stops at both ends.
 */
export function sheetSnapIndex(
  current: number,
  count: number,
  dragX: number,
  velocityX: number,
): number {
  'worklet';

  if (count <= 0) {
    return 0;
  }

  const travelled = -dragX / SHEET_STEP;
  const carried = -velocityX * (SHEET_MOMENTUM_SECONDS / SHEET_STEP);
  const crossed = Math.trunc(travelled);
  const rest = travelled - crossed;
  let step = crossed;

  if (rest >= SHEET_COMMIT_RATIO || rest + carried >= SHEET_COMMIT_RATIO) {
    step = crossed + 1;
  } else if (rest <= -SHEET_COMMIT_RATIO || rest + carried <= -SHEET_COMMIT_RATIO) {
    step = crossed - 1;
  }

  // A flick back the other way cancels the part step, not the badges crossed.
  if (rest > 0 && rest + carried < 0) {
    step = crossed;
  } else if (rest < 0 && rest + carried > 0) {
    step = crossed;
  }

  const limited = Math.min(SHEET_MAX_TRAVEL, Math.max(-SHEET_MAX_TRAVEL, step));
  return Math.min(count - 1, Math.max(0, current + limited));
}
