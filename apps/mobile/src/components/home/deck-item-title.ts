import { TODAY_COPY } from './constants/today-copy';
import type { DeckItem } from './types/today-deck';

/** The name the next-card label uses for whatever is behind the top card. */
export function deckItemTitle(item: DeckItem): string {
  if (item.type === 'challenge') {
    return item.challenge.title;
  }

  if (item.type === 'group') {
    return item.match.title;
  }

  if (item.type === 'finished') {
    return item.finish.challenge.title;
  }

  if (item.type === 'startGroup') {
    return TODAY_COPY.startGroupTitle;
  }

  return TODAY_COPY.dayDoneTitle;
}
