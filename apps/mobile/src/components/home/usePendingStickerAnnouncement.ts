import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { openPendingStickerAnnouncement } from '@/lib/open-pending-stickers';

/** After the done face (or on a quiet Today), deal any unseen sticker. */
export function usePendingStickerAnnouncement(isReady: boolean): void {
  useFocusEffect(
    useCallback(() => {
      if (!isReady) {
        return;
      }

      void openPendingStickerAnnouncement();
    }, [isReady]),
  );
}
