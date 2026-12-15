export type WalkProgressMilestone = 'halfway' | 'nearEnd' | 'goal';

/**
 * Which walk milestones were crossed between two progress ratios, in order.
 * Ratios outside 0–1 are ignored.
 */
export function walkProgressMilestonesCrossed(
  previousRatio: number | null,
  nextRatio: number | null,
): WalkProgressMilestone[] {
  if (nextRatio === null || nextRatio < 0) {
    return [];
  }

  const prev = previousRatio === null ? 0 : Math.min(Math.max(previousRatio, 0), 1);
  const next = Math.min(Math.max(nextRatio, 0), 1);
  if (next <= prev) {
    return [];
  }

  const crossed: WalkProgressMilestone[] = [];
  if (prev < 0.5 && next >= 0.5) {
    crossed.push('halfway');
  }
  if (prev < 0.9 && next >= 0.9) {
    crossed.push('nearEnd');
  }
  if (prev < 1 && next >= 1) {
    crossed.push('goal');
  }

  return crossed;
}