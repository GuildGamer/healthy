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
      body: 'Your card is ready. Drop it in the chat.',
    };
  }

  if (input.honorTitle) {
    return {
      title: input.honorTitle,
      body: 'Your highlight card is ready to share.',
    };
  }

  if (input.winnerDisplayName) {
    return {
      title: `${input.winnerDisplayName} took the top spot`,
      body: 'See your place · grab a card to share.',
    };
  }

  return {
    title: `${input.contestTitle} is settled`,
    body: 'Final board and share cards are in.',
  };
}
