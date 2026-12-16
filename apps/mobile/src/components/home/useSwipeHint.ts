import { useState } from 'react';

/**
 * Whether the deck should still show the swipe in this visit. Nothing is
 * remembered between opens: it is pending every time Home appears, and ends
 * the first time the member deals a card, by swipe or by the Next line.
 */
export function useSwipeHint(): { isHintPending: boolean; markHintSeen: () => void } {
  const [isHintPending, setIsHintPending] = useState(true);

  function markHintSeen() {
    setIsHintPending(false);
  }

  return { isHintPending, markHintSeen };
}
