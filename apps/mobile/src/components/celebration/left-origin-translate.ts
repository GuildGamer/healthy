/**
 * RN `scaleX` is centre-origin. After scaling, shift left so the bar still
 * grows from the left edge of a track of `trackWidth`.
 */
export function leftOriginTranslateX(trackWidth: number, scaleX: number): number {
  'worklet';
  if (trackWidth <= 0) {
    return 0;
  }

  const shift = -(trackWidth / 2) * (1 - scaleX);
  return shift === 0 ? 0 : shift;
}
