export type ResultTapStep = 'back' | 'next';

/** Stories split: the left third goes back, the rest goes on. */
export const RESULT_TAP_BACK_FRACTION = 1 / 3;
/** On the final board, only the edges step, so the list can still scroll and open a face. */
export const RESULT_TAP_EDGE = 64;
export const RESULT_TAP_MAX_DISTANCE = 12;

export function resultTapStep(
  x: number,
  width: number,
  edgeOnly: boolean,
): ResultTapStep | null {
  if (width <= 0) {
    return null;
  }

  if (edgeOnly) {
    if (x <= RESULT_TAP_EDGE) {
      return 'back';
    }
    if (x >= width - RESULT_TAP_EDGE) {
      return 'next';
    }
    return null;
  }

  return x < width * RESULT_TAP_BACK_FRACTION ? 'back' : 'next';
}
