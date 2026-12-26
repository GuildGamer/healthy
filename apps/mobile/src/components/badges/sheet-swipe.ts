/** Finger travel that moves one badge, in points. */
export const SHEET_STEP = 150;

/** A release past this share of a step goes to the next badge. */
export const SHEET_COMMIT_RATIO = 0.25;

/**
 * How far ahead a release looks, in seconds, so a flick can commit.
 * Same window the Today deck uses; the plan names a flick without a speed.
 */
export const SHEET_MOMENTUM_SECONDS = 0.2;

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

/** How present the next metal is: full in the middle, gone before a badge is a neighbour. */
export function sheetMetalOpacity(distance: number): number {
  'worklet';

  return Math.max(0, 1 - Math.abs(distance) / 0.8);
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
 * Where a release lands. Past a quarter step, or a flick that would carry it
 * there, moves one badge. Stops at both ends.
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

  const projected = dragX + velocityX * SHEET_MOMENTUM_SECONDS;
  const threshold = SHEET_STEP * SHEET_COMMIT_RATIO;
  let next = current;

  if (dragX <= -threshold || projected <= -threshold) {
    next = current + 1;
  } else if (dragX >= threshold || projected >= threshold) {
    next = current - 1;
  }

  return Math.min(count - 1, Math.max(0, next));
}
