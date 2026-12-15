export type MatchSettledPushCopy = {
  title: string;
  body: string;
};

export function matchSettledIdempotencyKey(matchId: string, userId: string): string {
  return `match_settled:${matchId}:${userId}`;
}

/**
 * Winner and honor holders get a personal hook; everyone else hears who took
 * the top spot and that their place and share card are waiting. Short, plain,
 * no dashes — enough curiosity to open.
 */
export function matchSettledPushCopy(input: {
  contestTitle: string;
  isWinner: boolean;
  winnerDisplayName: string | null;
  /** Viewer's primary honor title when they earned one (e.g. Comeback King!). */
  honorTitle?: string | null;
}): MatchSettledPushCopy {
  if (input.isWinner) {
    return {
      title: `You won ${input.contestTitle}`,
      body: "Card's ready to share.",
    };
  }

  if (input.honorTitle) {
    return {
      title: input.honorTitle,
      body: 'Highlight card ready.',
    };
  }

  if (input.winnerDisplayName) {
    return {
      title: `${input.winnerDisplayName} took the top spot`,
      body: 'See your place. Share a card.',
    };
  }

  return {
    title: `${input.contestTitle} is settled`,
    body: 'Final board is in.',
  };
}
