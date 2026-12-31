import { type BadgePendingEvent, isBadgeActive } from '@product/contract';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

/** The server hands badges out just after the contest settles, so look again. */
const RETRY_MS = 1200;
const MAX_LOOKS = 3;
/** Winning comes first when one contest earned both. */
const BADGE_ORDER = ['champion', 'iron_week'];

/** Badges this contest earned you and you have not been shown yet. */
export function contestBadges(
  events: readonly BadgePendingEvent[],
  matchId: string,
): BadgePendingEvent[] {
  return events
    .filter(
      (event) =>
        event.sourceKind === 'match_settled' &&
        event.sourceId === matchId &&
        BADGE_ORDER.includes(event.badgeId) &&
        isBadgeActive(event.badgeId),
    )
    .sort((left, right) => BADGE_ORDER.indexOf(left.badgeId) - BADGE_ORDER.indexOf(right.badgeId));
}

/** Never blocks the ending: no answer means no badge step. */
export function useContestBadges(matchId: string, isWaiting: boolean): BadgePendingEvent[] {
  const query = useQuery({
    queryKey: ['badges', 'pending', 'match', matchId],
    queryFn: async () => contestBadges((await apiClient.badges.pending()).events, matchId),
    enabled: isWaiting,
    refetchInterval: ({ state }) =>
      !state.data?.length && state.dataUpdateCount < MAX_LOOKS && !state.error ? RETRY_MS : false,
  });
  return query.data ?? [];
}
