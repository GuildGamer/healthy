import type { Href } from 'expo-router';
import { router } from 'expo-router';
import { apiClient } from '@/lib/api';
import { queueStickerAnnouncements } from '@/lib/sticker-announcement-session';

const EARNED_HREF = '/stickers/earned' as Href;

/**
 * After a finish screen leaves, open the rarest unseen sticker if any.
 * A failed fetch must not block the person from getting back to Today.
 */
export async function openPendingStickerAnnouncement(): Promise<boolean> {
  try {
    const pending = await apiClient.stickers.pending();
    if (pending.events.length === 0) {
      return false;
    }

    queueStickerAnnouncements(pending.events);
    router.push(EARNED_HREF);
    return true;
  } catch {
    return false;
  }
}
