import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';

const SWIPE_HINT_SEEN_KEY = 'today_swipe_hint_seen';

/**
 * The deck's swipe is taught once, by a nudge. Starts unseen-as-seen so a
 * returning member never sees the card move while the flag loads.
 */
export function useSwipeHint(): { isHintPending: boolean; markHintSeen: () => void } {
  const [isHintPending, setIsHintPending] = useState(false);

  useEffect(() => {
    let isActive = true;
    void SecureStore.getItemAsync(SWIPE_HINT_SEEN_KEY).then((seen) => {
      if (isActive && seen !== 'true') {
        setIsHintPending(true);
      }
    });

    return () => {
      isActive = false;
    };
  }, []);

  function markHintSeen() {
    if (!isHintPending) {
      return;
    }

    setIsHintPending(false);
    void SecureStore.setItemAsync(SWIPE_HINT_SEEN_KEY, 'true');
  }

  return { isHintPending, markHintSeen };
}
