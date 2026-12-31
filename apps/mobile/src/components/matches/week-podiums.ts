import type { MatchBoard, MatchMetric } from '@product/client';
import { ordinal } from '@/components/home/today-labels';
import { topAccoladeByUser } from './accolades';
import { WEEK_COPY } from './match-copy';
import { amountText } from './match-metric';

type WeekPodiums = NonNullable<MatchBoard['weekPodiums']>;
export type WeekPlace = WeekPodiums['places'][number];

/** One person's top-three weeks, best first; of two equal places, the later one. */
export type WeekPodium = {
  userId: string;
  weekCount: number;
  best: WeekPlace;
  places: readonly WeekPlace[];
};

/** Who stood on a week's podium, and in which weeks. Empty for a contest without weeks. */
export function weekPodiumByUser(
  board: Pick<MatchBoard, 'weekPodiums'>,
): ReadonlyMap<string, WeekPodium> {
  const { weekPodiums } = board;
  const byUser = new Map<string, WeekPlace[]>();
  for (const place of weekPodiums?.places ?? []) {
    byUser.set(place.userId, [...(byUser.get(place.userId) ?? []), place]);
  }

  return new Map(
    [...byUser].flatMap(([userId, places]) => {
      const sorted = places.sort((a, b) => a.rank - b.rank || b.week - a.week);
      const [best] = sorted;
      return best
        ? [[userId, { userId, weekCount: weekPodiums?.weekCount ?? 0, best, places: sorted }]]
        : [];
    }),
  );
}

/** "Won week 3" or "2nd in week 2". */
export function weekPlaceTitle({ rank, week }: Pick<WeekPlace, 'rank' | 'week'>): string {
  return rank === 1 ? WEEK_COPY.won(week) : WEEK_COPY.placeIn(ordinal(rank), week);
}

/** The line under a bar: the best week, then the next one or what it took. */
export function weekPodiumLine(
  { best, places }: WeekPodium,
  metric: MatchMetric,
): { title: string; proof: string } {
  const [, next] = places;
  return {
    title: weekPlaceTitle(best),
    proof: next ? weekPlaceTitle(next) : amountText(metric, best.score),
  };
}

/** One line each on the final board. A week's podium beats a side title. */
export function finalLineByUser(
  board: Pick<MatchBoard, 'weekPodiums' | 'honors' | 'metric' | 'scoringMode'>,
): ReadonlyMap<string, { title: string; proof: string }> {
  const weeks = [...weekPodiumByUser(board)].map(
    ([userId, podium]) => [userId, weekPodiumLine(podium, board.metric)] as const,
  );
  return new Map([...topAccoladeByUser(board), ...weeks]);
}

/** Weeks that fit side by side on a card. */
const CARD_WEEKS = 4;

/**
 * The weeks a card draws, in order. A long contest shows your best ones and
 * fills the rest with the weeks nearest to them.
 */
export function cardWeeks({
  weekCount,
  places,
}: WeekPodium): { week: number; rank: number | null }[] {
  const ranks = new Map(places.map((place) => [place.week, place.rank]));
  const best = places.slice(0, CARD_WEEKS).map((place) => place.week);
  const distance = (week: number) => Math.min(...best.map((shown) => Math.abs(shown - week)));
  const rest = Array.from({ length: weekCount }, (_, index) => index + 1)
    .filter((week) => !ranks.has(week))
    .sort((a, b) => distance(a) - distance(b) || a - b);

  return [...best, ...rest]
    .slice(0, CARD_WEEKS)
    .sort((a, b) => a - b)
    .map((week) => ({ week, rank: ranks.get(week) ?? null }));
}
