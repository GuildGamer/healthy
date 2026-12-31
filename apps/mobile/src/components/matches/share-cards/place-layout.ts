import type { MatchStanding } from '@product/client';
import type { CardBlockShape } from './CardStage';

export type PlacedNeighbour = {
  standing: MatchStanding;
  shape: CardBlockShape;
  isAhead: boolean;
};

export type PlaceLayout = {
  you: MatchStanding;
  youShape: CardBlockShape;
  neighbours: PlacedNeighbour[];
};

const FLAT = [0, 0] as const;
const LEAN = [0.11, 0.11] as const;
const YOU_TOP = 284;
/** Tops on the card: someone ahead stands taller than you, anyone behind lower. */
const AHEAD_TOP = 250;
const BEHIND_TOP = 306;
const FURTHER_BEHIND_TOP = 330;

function side(x: number, width: number, top: number): CardBlockShape {
  return { x, width, top, lid: 18, slant: FLAT };
}

/**
 * You always have the middle of your own picture. Beside you are the people
 * right ahead and right behind; a winner has second and third instead. With
 * only one other to show, the two of you share the card.
 */
export function placeLayout(scored: readonly MatchStanding[]): PlaceLayout | null {
  const index = scored.findIndex((row) => row.isYou);
  const you = scored[index];
  if (!you) {
    return null;
  }

  const ahead = scored[index - 1];
  const behind = scored[index + 1];
  const middle: CardBlockShape = { x: 88, width: 184, top: YOU_TOP, lid: 24, slant: LEAN };

  if (!ahead && behind) {
    const third = scored[index + 2];
    if (!third) {
      return {
        you,
        youShape: { ...middle, x: 12 },
        neighbours: [{ standing: behind, shape: side(196, 144, BEHIND_TOP), isAhead: false }],
      };
    }
    return {
      you,
      youShape: middle,
      neighbours: [
        { standing: behind, shape: side(0, 88, BEHIND_TOP), isAhead: false },
        { standing: third, shape: side(272, 88, FURTHER_BEHIND_TOP), isAhead: false },
      ],
    };
  }

  if (ahead && !behind) {
    return {
      you,
      youShape: { ...middle, x: 164 },
      neighbours: [{ standing: ahead, shape: side(20, 144, AHEAD_TOP), isAhead: true }],
    };
  }

  return {
    you,
    youShape: middle,
    neighbours:
      ahead && behind
        ? [
            { standing: ahead, shape: side(0, 88, AHEAD_TOP), isAhead: true },
            { standing: behind, shape: side(272, 88, FURTHER_BEHIND_TOP), isAhead: false },
          ]
        : [],
  };
}
