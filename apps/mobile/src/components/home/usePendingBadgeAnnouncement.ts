import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { openPendingBadgeAnnouncement } from '@/lib/open-pending-badges';

/** After the done face (or on a quiet Today), deal any unseen badge. */
export function usePendingBadgeAnnouncement(isReady: boolean): void {
  useFocusEffect(
    useCallback(() => {
      if (!isReady) {
        return;
      }

      void openPendingBadgeAnnouncement();
    }, [isReady]),
  );
}
