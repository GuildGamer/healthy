import { DECK_SIDE_PEEK } from '@/components/deck';
import { deckCardWidth } from './deck-peek';

describe('deckCardWidth', () => {
  it.each([280, 335, 350, 390])('leaves a %ppt stack a sliver of the next card', (stackWidth) => {
    expect(stackWidth - deckCardWidth(stackWidth)).toBe(DECK_SIDE_PEEK);
  });

  it('takes the full width before the deck has been measured', () => {
    expect(deckCardWidth(0)).toBe(0);
    expect(deckCardWidth(12)).toBe(12);
  });
});
