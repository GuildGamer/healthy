import type { Href } from 'expo-router';
import { router } from 'expo-router';
import { apiClient } from '@/lib/api';
import { queueBadgeAnnouncements } from '@/lib/badge-announcement-session';

const EARNED_HREF = '/badges/earned' as Href;

/**
 * After a finish screen leaves, open the rarest unseen badge if any.
 * A failed fetch must not block the person from getting back to Today.
 */
export async function openPendingBadgeAnnouncement(): Promise<boolean> {
  try {
    const pending = await apiClient.badges.pending();
    if (pending.events.length === 0) {
      return false;
    }

    queueBadgeAnnouncements(pending.events);
    router.push(EARNED_HREF);
    return true;
  } catch {
    return false;
  }
}
