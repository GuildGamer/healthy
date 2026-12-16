import { DECK_CARD_HEIGHT, DECK_PEEK_INSET, DECK_PEEK_OFFSET } from '@/components/deck';

export type DeckPeekGeometry = {
  /** Shrinks a card behind so it sits `DECK_PEEK_INSET` in on each side, per layer. */
  restingScale: number;
  /** Lifts it so only its top `DECK_PEEK_OFFSET` shows above the layer in front, per layer. */
  restingLift: number;
};

/**
 * Where a card behind rests. Layer 1 is the next card; layer 2 is the one
 * behind that, showing one more edge. Scaling shrinks a card towards its
 * centre, so the lift has to make up for the top edge moving down.
 */
export function deckPeekGeometry(cardWidth: number, layer = 1): DeckPeekGeometry {
  const peekOffset = DECK_PEEK_OFFSET * layer;
  const peekInset = DECK_PEEK_INSET * layer;

  if (cardWidth <= peekInset * 2) {
    return { restingScale: 1, restingLift: -peekOffset };
  }

  const restingScale = (cardWidth - peekInset * 2) / cardWidth;
  const restingLift = -peekOffset - (DECK_CARD_HEIGHT * (1 - restingScale)) / 2;
  return { restingScale, restingLift };
}
