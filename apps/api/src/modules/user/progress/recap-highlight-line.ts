const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

/** 5,940 is "5.9k", rounded down as on the app's own share cards (`compact-count.ts`). */
function compactCount(count: number): string {
  if (count < 1000) {
    return String(count);
  }
  const [size, suffix] = count < 1_000_000 ? [1000, 'k'] : [1_000_000, 'M'];
  const tenths = Math.floor((count * 10) / size);
  return `${tenths >= 1000 ? Math.floor(tenths / 10) : tenths / 10}${suffix}`;
}

/** "1.2k push-ups", or "10:20 plank": the activity on a recap ticket, worded as the app's card words it. */
export function recapHighlightLine(
  highlight: { metric: string; count: number; unit: string } | null,
): string | null {
  if (!highlight) {
    return null;
  }

  const { metric, count, unit } = highlight;
  if (metric === 'plank') {
    const minutes = Math.floor(count / SECONDS_PER_MINUTE);
    return count < SECONDS_PER_HOUR
      ? `${minutes}:${String(count % SECONDS_PER_MINUTE).padStart(2, '0')} plank`
      : `${compactCount(minutes)} plank minutes`;
  }
  return `${compactCount(count)} ${count === 1 ? unit.replace(/s$/u, '') : unit}`;
}
