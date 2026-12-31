/**
 * A count the way people say it on a card: 5,940 is "5.9k". Always rounded
 * down, so nobody is credited with a rep they did not do.
 */
export function compactCount(count: number): string {
  if (count < 1000) {
    return String(count);
  }

  const [size, suffix] = count < 1_000_000 ? [1000, 'k'] : [1_000_000, 'M'];
  const tenths = Math.floor((count * 10) / size);
  // Past a hundred the decimal is noise.
  const value = tenths >= 1000 ? Math.floor(tenths / 10) : tenths / 10;
  return `${value}${suffix}`;
}

/** `compactCount` for text that may or may not be a whole number, commas included. */
export function compactValue(value: string): string {
  return /^(\d+|\d{1,3}(,\d{3})+)$/u.test(value)
    ? compactCount(Number(value.replaceAll(',', '')))
    : value;
}
