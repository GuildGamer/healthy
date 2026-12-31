export type ResultTapDirection = 'back' | 'next';

/** As in Stories: the left third goes back, the rest goes on. */
const BACK_SHARE = 1 / 3;

export function resultTapDirection(x: number, width: number): ResultTapDirection {
  'worklet';
  return x < width * BACK_SHARE ? 'back' : 'next';
}
