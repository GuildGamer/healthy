/** A drag past this share of the card deals, once momentum is counted in. */
export const DEAL_COMMIT_RATIO = 0.35;
/** A flick shorter than this is a slip, not a deal. */
export const DEAL_MIN_TRAVEL = 24;
/** How far ahead a release looks, in seconds, to count the flick's momentum. */
export const DEAL_MOMENTUM_SECONDS = 0.2;
/** Past the first or last card the drag gives this much, like an iOS list edge. */
const RUBBER_BAND_FACTOR = 0.55;

export type DealDecision = 'forward' | 'back' | 'settle';

/**
 * Whether a released drag deals the next card, the previous one, or springs
 * back. One projected landing point carries both the distance and the speed,
 * so a drag one way that ends with a flick the other cannot deal the wrong way.
 */
export function dealDecision(dx: number, velocityX: number, cardWidth: number): DealDecision {
  'worklet';

  if (Math.abs(dx) < DEAL_MIN_TRAVEL) {
    return 'settle';
  }

  const projected = dx + velocityX * DEAL_MOMENTUM_SECONDS;
  const threshold = Math.max(cardWidth, 1) * DEAL_COMMIT_RATIO;

  if (projected <= -threshold) {
    return 'forward';
  }

  if (projected >= threshold) {
    return 'back';
  }

  return 'settle';
}

/** Whether letting go now would deal, for the tick the hand feels mid-drag. */
export function isPastCommit(dx: number, cardWidth: number): boolean {
  'worklet';

  return dealDecision(dx, 0, cardWidth) !== 'settle';
}

/** The card's offset while dragging: with the finger, or held back past either end. */
export function resistedDrag(
  dx: number,
  cardWidth: number,
  canGoBack: boolean,
  canGoForward: boolean,
): number {
  'worklet';

  const isPastEnd = (dx > 0 && !canGoBack) || (dx < 0 && !canGoForward);
  if (!isPastEnd) {
    return dx;
  }

  const width = Math.max(cardWidth, 1);
  const held = (1 - 1 / ((Math.abs(dx) * RUBBER_BAND_FACTOR) / width + 1)) * width;
  return dx < 0 ? -held : held;
}
