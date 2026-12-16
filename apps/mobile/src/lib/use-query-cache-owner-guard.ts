import { useIsRestoring, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useSession } from '@/lib/auth-client';
import { cachedHomeOwnerId } from '@/lib/home-bootstrap';
import { clearPersistedQueryCache } from '@/lib/query-cache-persistence';

/**
 * Drops the query cache, in memory and on disk, once it belongs to somebody
 * other than the signed-in person: after sign-out, an expired session, or a
 * different account signing in on the same phone.
 */
export function useQueryCacheOwnerGuard(): void {
  const queryClient = useQueryClient();
  const isRestoring = useIsRestoring();
  const { data: session, isPending } = useSession();
  const sessionUserId = session?.user.id ?? null;

  useEffect(() => {
    if (isRestoring || isPending) {
      return;
    }

    const ownerId = cachedHomeOwnerId(queryClient);
    if (ownerId === null || ownerId === sessionUserId) {
      return;
    }

    queryClient.clear();
    void clearPersistedQueryCache();
  }, [isPending, isRestoring, queryClient, sessionUserId]);
}
