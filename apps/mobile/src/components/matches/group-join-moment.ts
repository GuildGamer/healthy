import type { MatchStanding } from '@product/client';

/**
 * Members who just became active: pending→active, or new to the standings list.
 */
export function membersWhoJustJoined(
  previous: readonly MatchStanding[] | null,
  next: readonly MatchStanding[],
): MatchStanding[] {
  if (!previous?.length) {
    return [];
  }

  const prevById = new Map(previous.map((row) => [row.userId, row]));

  return next.filter((row) => {
    if (row.isYou) {
      return false;
    }

    const before = prevById.get(row.userId);
    if (!before) {
      return !row.isPending;
    }

    return before.isPending && !row.isPending;
  });
}