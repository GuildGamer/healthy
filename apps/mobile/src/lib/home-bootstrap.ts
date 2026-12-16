import type { HomeBootstrapOutput, MatchListItem } from '@product/client';
import { type QueryClient, queryOptions } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { applyPoseGateToCache } from '@/lib/pose/pose-gate-remote';

export const HOME_BOOTSTRAP_QUERY_KEY = ['home', 'bootstrap'] as const;
/** Today's live groups; under `matches` so any group invalidation refreshes them. */
export const LIVE_GROUPS_QUERY_KEY = ['matches', 'live'] as const;

/**
 * Fills the per-resource keys Today reads, so their own queries stay warm for
 * later invalidation refetches instead of fetching again on first paint.
 */
function seedHomeCaches(queryClient: QueryClient, data: HomeBootstrapOutput): void {
  queryClient.setQueryData(['me'], data.me);
  queryClient.setQueryData(['challenges', 'today'], data.today);
  queryClient.setQueryData(['challenges', 'today', 'details', data.today.dayKey], data.details);
  // An older API omits the field; Today's own groups query fetches instead.
  if (data.liveGroups) {
    queryClient.setQueryData<MatchListItem[]>(LIVE_GROUPS_QUERY_KEY, data.liveGroups);
  }
  applyPoseGateToCache(queryClient, data.poseGate);
}

export function homeBootstrapQueryOptions(queryClient: QueryClient) {
  return queryOptions({
    queryKey: HOME_BOOTSTRAP_QUERY_KEY,
    queryFn: async () => {
      const data = await apiClient.getHomeBootstrap();
      seedHomeCaches(queryClient, data);
      return data;
    },
  });
}

/** Whose Today the cache holds, so another account never sees it. */
export function cachedHomeOwnerId(queryClient: QueryClient): string | null {
  return queryClient.getQueryData<HomeBootstrapOutput>(HOME_BOOTSTRAP_QUERY_KEY)?.me.id ?? null;
}
