export type RankPassMoment = {
  previousRank: number;
  nextRank: number;
};

/** True when your standing rank improved (a lower number is better). */
export function detectRankPass(
  previousRank: number | null,
  nextRank: number | null,
): RankPassMoment | null {
  if (previousRank === null || nextRank === null) {
    return null;
  }

  if (nextRank >= previousRank || nextRank <= 0) {
    return null;
  }

  return { previousRank, nextRank };
}