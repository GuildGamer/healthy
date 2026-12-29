/** Tallest block, always first place. Everyone else is drawn against it. */
export const PODIUM_FRONT_MAX = 199;
/** Shortest block that still holds its place number. */
export const PODIUM_FRONT_MIN = 104;
/** Below this share of the lead a block is as short as it gets. */
const FLOOR_SHARE = 0.5;
/** Being behind has to show, even by one rep. */
const MIN_STEP = 18;

export type PodiumSide = 'left' | 'middle' | 'right';
export type PodiumSlot = { index: number; side: PodiumSide };

/** Second, first, third. Two people stand side by side, leader first. */
export function podiumSlots(count: number): PodiumSlot[] {
  if (count <= 0) {
    return [];
  }

  if (count === 1) {
    return [{ index: 0, side: 'middle' }];
  }

  if (count === 2) {
    return [
      { index: 0, side: 'left' },
      { index: 1, side: 'right' },
    ];
  }

  return [
    { index: 1, side: 'left' },
    { index: 0, side: 'middle' },
    { index: 2, side: 'right' },
  ];
}

/**
 * Block heights from scores in rank order, so a close race looks close. The
 * curve keeps small gaps small without letting a runaway leader flatten
 * everyone to nothing; level scores stand level.
 */
export function podiumHeights(scores: readonly number[]): number[] {
  const lead = Math.max(0, ...scores);
  const heights: number[] = [];

  scores.forEach((score, index) => {
    const share = lead > 0 ? score / lead : 0;
    const above = Math.min(Math.max((share - FLOOR_SHARE) / (1 - FLOOR_SHARE), 0), 1);
    const raw = PODIUM_FRONT_MIN + (PODIUM_FRONT_MAX - PODIUM_FRONT_MIN) * above * above;
    const previous = heights[index - 1];
    const isBehind = previous !== undefined && score < (scores[index - 1] ?? 0);
    const ceiling = isBehind ? previous - MIN_STEP : (previous ?? PODIUM_FRONT_MAX);
    heights.push(Math.round(Math.max(Math.min(raw, ceiling), PODIUM_FRONT_MIN)));
  });

  return heights;
}
