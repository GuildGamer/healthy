import { DECK_SIDE_PEEK } from '@/components/deck';

/**
 * The width of a card in the pager, so the next one shows a `DECK_SIDE_PEEK`
 * sliver on the right. Before the deck is measured the card takes the full width.
 */
export function deckCardWidth(stackWidth: number): number {
  if (stackWidth <= DECK_SIDE_PEEK) {
    return Math.max(stackWidth, 0);
  }

  return stackWidth - DECK_SIDE_PEEK;
}
