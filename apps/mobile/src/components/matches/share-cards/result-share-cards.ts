import type { MatchBoard } from '@product/client';
import type { BadgePendingEvent } from '@product/contract';
import { ordinal } from '@/components/home/today-labels';
import { type Accolade, boardAccolades } from '../accolades';
import { resultShareLine } from '../group-history';
import { RESULT_COPY, WEEK_COPY } from '../match-copy';
import { finishers } from '../result/result-plan';
import { type WeekPodium, weekPlaceTitle, weekPodiumByUser } from '../week-podiums';
import { cardLabel } from './card-label';

/** `name` is what a screen reader calls the card; `caption` goes out with it. */
export type ResultShareCard = { key: string; name: string; caption: string } & (
  | { kind: 'badge'; event: BadgePendingEvent }
  | { kind: 'accolade'; accolade: Accolade }
  | { kind: 'weeks'; podium: WeekPodium }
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

  const podium = weekPodiumByUser(board).get(you.userId);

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
    ...(podium ? [weekPodiumCard(board, podium)] : []),
    {
      kind: 'place',
      key: 'place',
      name: RESULT_COPY.yourPlaceCard(ordinal(you.rank)),
      caption: resultShareLine(board),
    },
  ];
}

/** Your weeks on the podium go out as one card, however many there were. */
function weekPodiumCard(board: MatchBoard, podium: WeekPodium): ResultShareCard {
  const { best, places } = podium;
  const group = cardLabel(board);
  const caption =
    places.length > 1
      ? WEEK_COPY.sharePodiums(places.length, group)
      : best.rank === 1
        ? WEEK_COPY.shareWon(best.week, group)
        : WEEK_COPY.shareLine(ordinal(best.rank), best.week, group);
  return { kind: 'weeks', key: 'weeks', name: weekPlaceTitle(best), caption, podium };
}
