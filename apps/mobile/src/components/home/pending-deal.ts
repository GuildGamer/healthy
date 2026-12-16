export interface PendingDeal {
  /** Starts a deal to `index`, or says no because one is already leaving. */
  begin: (index: number) => boolean;
  /** Takes the card the deal is going to, once. Later calls get null. */
  finish: () => number | null;
  isActive: () => boolean;
}

/**
 * A card leaving the deck takes a third of a second, and the member can swipe
 * again before it is gone. This holds which card the leaving deal is heading
 * to, so whichever comes first, the animation ending or the next touch, moves
 * the deck on exactly once and never twice to the same card.
 */
export function createPendingDeal(): PendingDeal {
  let pendingIndex: number | null = null;

  return {
    begin(index) {
      if (pendingIndex !== null) {
        return false;
      }

      pendingIndex = index;
      return true;
    },
    finish() {
      const index = pendingIndex;
      pendingIndex = null;
      return index;
    },
    isActive: () => pendingIndex !== null,
  };
}
