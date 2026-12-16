import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';

/** Not the old text hint's key: that was shown once, and this one waits for a real swipe. */
const SWIPE_HINT_SEEN_KEY = 'today_swiped_once';

/**
 * Whether the member still has the swipe to learn. It starts as learned, so a
 * returning member never sees the card move while the flag loads, and it
 * ends the first time they swipe.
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
