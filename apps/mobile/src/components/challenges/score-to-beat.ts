type StandingScore = {
  score: number;
  isYou: boolean;
};

type ScoreToBeatInput = {
  yourScore: number;
  standings: StandingScore[];
};

/**
 * The score the viewer is chasing on a contest board: the next rival score
 * strictly above theirs, or their own score when they lead (beating it extends
 * the lead), or null when nobody has posted a score yet.
 */
export function scoreToBeat(input: ScoreToBeatInput): number | null {
  const { yourScore, standings } = input;

  if (standings.length === 0) {
    return null;
  }

  const rivalScores = standings.filter((row) => !row.isYou).map((row) => row.score);
  const scoresAboveYou = rivalScores.filter((score) => score > yourScore);

  if (scoresAboveYou.length > 0) {
    return Math.min(...scoresAboveYou);
  }

  const anyScored = standings.some((row) => row.score > 0);
  if (!anyScored && yourScore === 0) {
    return null;
  }

  return yourScore;
}