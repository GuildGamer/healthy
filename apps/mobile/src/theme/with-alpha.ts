/**
 * A brand hex at a given opacity, for tinted fills such as a condition's soft
 * circle. Expects the six-digit `#RRGGBB` form the palettes use.
 */
export function withAlpha(hexColor: string, opacity: number): string {
  const clamped = Math.min(Math.max(opacity, 0), 1);
  const alpha = Math.round(clamped * 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
  return `${hexColor}${alpha}`;
}

/**
 * Two brand hexes mixed, `amount` of the first: the workout mat's top is its
 * activity tone mixed into the sheet surface. Six-digit `#RRGGBB` in and out.
 */
export function mixHex(first: string, second: string, amount: number): string {
  const weight = Math.min(Math.max(amount, 0), 1);
  const channel = (hex: string, at: number) => Number.parseInt(hex.slice(at, at + 2), 16);
  const mixed = [1, 3, 5].map((at) =>
    Math.round(channel(first, at) * weight + channel(second, at) * (1 - weight))
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${mixed.join('').toUpperCase()}`;
}
