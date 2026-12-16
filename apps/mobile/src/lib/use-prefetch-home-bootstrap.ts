import { useIsRestoring, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { cachedHomeOwnerId, homeBootstrapQueryOptions } from '@/lib/home-bootstrap';

/**
 * Starts Today's bootstrap while launch is still resolving the route, so it
 * overlaps `/me` and the redirect instead of waiting for Today to mount.
 * Only for someone whose Today is already cached: they have finished
 * onboarding, so the route will land there.
 */
export function usePrefetchHomeBootstrap(sessionUserId: string | undefined): void {
  const queryClient = useQueryClient();
  const isRestoring = useIsRestoring();

  useEffect(() => {
    if (isRestoring || !sessionUserId) {
      return;
    }

    if (cachedHomeOwnerId(queryClient) !== sessionUserId) {
      return;
    }

    void queryClient.prefetchQuery(homeBootstrapQueryOptions(queryClient));
  }, [isRestoring, queryClient, sessionUserId]);
}
