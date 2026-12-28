/** Finger travel that moves one badge, in points. */
export const SHEET_STEP = 110;

/** Let go past this and the swipe counts, however slowly it was made. */
export const SHEET_COMMIT_DISTANCE = 16;

/** Points a second. A flick this fast counts even when the finger barely moved. */
export const SHEET_FLICK_SPEED = 200;

/** Points a second. Only a clear flick back calls a swipe off, not a finger wobbling as it lifts. */
export const SHEET_CANCEL_SPEED = 400;

/** Settles quickly, with only a hint of overshoot. */
export const SHEET_SPRING = { duration: 380, dampingRatio: 0.82 } as const;

/** The row has come to rest by now, so drawing new badges cannot make it stutter. */
export const SHEET_REST_MS = 450;

/** Slower than the spring closes a gap by itself, so the finger's speed adds no overshoot. */
const RELEASE_SPEED_PER_POINT = 12;

/** How much the row still gives when pulled past either end. */
const END_GIVE = 0.3;

/** How much it gives past the next badge, since one swipe only goes that far. */
const NEXT_GIVE = 0.12;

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

/**
 * The row under the finger. It follows freely up to the badge either side of
 * `from`, the one the swipe started on, then holds there: what you see is
 * where it will land. Past the first or last badge it only gives a little.
 */
export function sheetDragOffset(offset: number, from: number, count: number): number {
  'worklet';

  const first = 0;
  const last = Math.max(0, count - 1);
  const low = sheetRestOffset(Math.max(first, from - 1));
  const high = sheetRestOffset(Math.min(last, from + 1));
  if (offset < low) {
    return low + (offset - low) * (from <= first ? END_GIVE : NEXT_GIVE);
  }

  return offset > high ? high + (offset - high) * (from >= last ? END_GIVE : NEXT_GIVE) : offset;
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
 * Where a release lands: one badge along in the direction of the swipe, never
 * more, or back where it started if the finger hardly moved or flicked back.
 */
export function sheetSnapIndex(
  current: number,
  count: number,
  dragX: number,
  velocityX: number,
): number {
  'worklet';

  if (count <= 0 || dragX === 0) {
    return current;
  }

  // Dragging left brings the next badge in.
  const direction = dragX < 0 ? 1 : -1;
  const speed = -velocityX * direction;
  const isCancelled = speed <= -SHEET_CANCEL_SPEED;
  const isSwipe = Math.abs(dragX) >= SHEET_COMMIT_DISTANCE || speed >= SHEET_FLICK_SPEED;
  const next = isSwipe && !isCancelled ? current + direction : current;
  return Math.min(count - 1, Math.max(0, next));
}

/**
 * Speed handed to the spring on release, in points a second. It keeps the
 * finger's pace but only as much as the way left can take, so a hard flick
 * glides in instead of shooting past the badge it lands on.
 */
export function sheetReleaseVelocity(velocityX: number, offset: number, rest: number): number {
  'worklet';

  const left = rest - offset;
  const speed = -velocityX;
  if (left * speed <= 0) {
    return 0;
  }

  const limit = Math.abs(left) * RELEASE_SPEED_PER_POINT;
  return Math.sign(speed) * Math.min(Math.abs(speed), limit);
}

/** Which way a tap goes: the badge on that side, or nowhere when it lands on the middle one. */
export function sheetTapStep(x: number, width: number, badgeSize: number): -1 | 0 | 1 {
  'worklet';

  const fromMiddle = x - width / 2;
  if (Math.abs(fromMiddle) < badgeSize * 0.42) {
    return 0;
  }

  return fromMiddle < 0 ? -1 : 1;
}
