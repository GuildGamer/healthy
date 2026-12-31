import type { MatchBoard } from '@product/client';
import type { BadgePendingEvent } from '@product/contract';
import { ordinal } from '@/components/home/today-labels';
import { type Accolade, boardAccolades } from '../accolades';
import { resultShareLine } from '../group-history';
import { RESULT_COPY } from '../match-copy';
import { finishers } from '../result/result-plan';

/** `name` is what a screen reader calls the card; `caption` goes out with it. */
export type ResultShareCard = { key: string; name: string; caption: string } & (
  | { kind: 'badge'; event: BadgePendingEvent }
  | { kind: 'accolade'; accolade: Accolade }
  | { kind: 'place' }
);

/** Everything you can share from an ending, best first. Empty when you did not score. */
export function resultShareCards(
  board: MatchBoard,
  badges: readonly BadgePendingEvent[],
): ResultShareCard[] {
  const you = finishers(board.standings).find((row) => row.isYou);
  if (!you) {
    return [];
  }

  return [
    ...badges.map((event): ResultShareCard => ({
      kind: 'badge',
      key: `badge-${event.badgeId}`,
      name: event.badge.name,
      caption: `${event.badge.name} · Beatset`,
      event,
    })),
    ...boardAccolades(board)
      .filter((accolade) => accolade.userId === you.userId)
      .map((accolade): ResultShareCard => ({
        kind: 'accolade',
        key: `accolade-${accolade.kind}`,
        name: accolade.title,
        caption: accolade.shareText,
        accolade,
      })),
    {
      kind: 'place',
      key: 'place',
      name: RESULT_COPY.yourPlaceCard(ordinal(you.rank)),
      caption: resultShareLine(board),
    },
  ];
}
