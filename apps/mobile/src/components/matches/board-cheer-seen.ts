import type { MatchReactionReceived } from '@product/contract/match-board';

/** Stable key for a received cheer within one group calendar day. */
export function boardCheerSeenKey(
  matchId: string,
  dayKey: string,
  cheer: Pick<MatchReactionReceived, 'fromUserId' | 'sentAt'>,
): string {
  return `${matchId}:${dayKey}:${cheer.fromUserId}:${cheer.sentAt}`;
}

export function unseenBoardCheers(
  cheers: readonly MatchReactionReceived[] | undefined,
  seenKeys: ReadonlySet<string>,
  matchId: string,
  dayKey: string,
): MatchReactionReceived[] {
  if (!cheers?.length) {
    return [];
  }

  return cheers.filter(
    (cheer) =>
      cheer.kind === 'cheer' && !seenKeys.has(boardCheerSeenKey(matchId, dayKey, cheer)),
  );
}