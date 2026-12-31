import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { apiClient } from '@/lib/api';
import { usePendingSync } from '@/lib/pending-sync-store';
import { afterSetLine } from './week-round';

/**
 * Where the set you just did leaves you against your number. Says nothing
 * until the board has answered since this screen opened, so it can never
 * read out yesterday's total.
 */
export function useWeekNumberLine(matchId: string | undefined): string | null {
  const waiting = usePendingSync().pendingCountByMatchId.get(matchId ?? '') ?? 0;
  const query = useQuery({
    queryKey: ['matches', 'detail', matchId],
    queryFn: () => apiClient.getMatch({ matchId: matchId ?? '' }),
    enabled: Boolean(matchId),
    refetchOnMount: 'always',
  });
  const { refetch } = query;

  // A set that was waiting has landed, so the server's own total is the one to read.
  useEffect(() => {
    if (matchId && waiting === 0) {
      void refetch();
    }
  }, [matchId, refetch, waiting]);

  const match = query.data;
  if (!match?.weekly || match.status !== 'open' || query.isFetching || query.isError) {
    return null;
  }

  return afterSetLine(match.metric, match.weekly, waiting);
}
