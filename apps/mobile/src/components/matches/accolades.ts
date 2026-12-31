import type { MatchBoard, MatchHonor, MatchHonorKind } from '@product/client';
import { ACCOLADE_COPY } from './match-copy';
import { formatBoardScore, isHoldMetric } from './match-metric';

/**
 * The titles people earn in a contest, best first. Winning is told by the
 * podium and playing every day by the All in badge, so neither is here.
 */
const ACCOLADE_ORDER = [
  'comeback',
  'photo_finish',
  'fastest_set',
  'best_set',
  'biggest_day',
  'first_score',
] as const satisfies readonly MatchHonorKind[];

export type AccoladeKind = (typeof ACCOLADE_ORDER)[number];

/** Words, never a badge. */
export type Accolade = {
  kind: AccoladeKind;
  userId: string;
  /** "Comeback King" */
  title: string;
  /** "5th to 2nd" */
  proof: string;
  /** The proof as a share card says it: one big figure and the words under it. */
  figure: string;
  figureNote: string;
  /** Comeback only: where they were at halfway. */
  startedAt: string | null;
  shareText: string;
};

type AccoladeBoard = Pick<MatchBoard, 'honors' | 'metric' | 'scoringMode'>;

function isAccoladeKind(kind: MatchHonorKind): kind is AccoladeKind {
  return (ACCOLADE_ORDER as readonly MatchHonorKind[]).includes(kind);
}

type Proof = Pick<Accolade, 'proof' | 'figure' | 'figureNote' | 'startedAt'>;

/** The server sends the proof as a finished line, so the figure is read back out of it. */
function readProof(board: AccoladeBoard, honor: MatchHonor, kind: AccoladeKind): Proof {
  const plain: Proof = {
    proof: honor.proof,
    figure: '',
    figureNote: honor.proof,
    startedAt: null,
  };
  const [count = '', seconds = ''] = honor.proof.match(/\d+/gu) ?? [];

  switch (kind) {
    case 'comeback': {
      const [from, to] = honor.proof.split('→').map((part) => part.trim());
      return from && to
        ? { proof: ACCOLADE_COPY.climbed(from, to), figure: to, figureNote: '', startedAt: from }
        : plain;
    }
    case 'best_set':
    case 'biggest_day': {
      if (!count) {
        return plain;
      }
      const when = kind === 'best_set' ? ACCOLADE_COPY.inOneGo : ACCOLADE_COPY.inOneDay;
      const score = formatBoardScore('cumulative_total', board.metric, Number(count));
      const isReps = board.metric !== 'walk';
      const note = isReps ? when : `${score.unit} ${when}`;
      return { ...plain, proof: `${score.value} ${note}`, figure: score.value, figureNote: note };
    }
    case 'fastest_set':
      return count && seconds
        ? {
            ...plain,
            proof: ACCOLADE_COPY.fast(count, seconds),
            figure: count,
            figureNote: ACCOLADE_COPY.inSeconds(seconds),
          }
        : plain;
    case 'first_score':
      return {
        ...plain,
        proof: ACCOLADE_COPY.openedTheBoard,
        figure: ACCOLADE_COPY.first,
        figureNote: ACCOLADE_COPY.onTheBoard,
      };
    case 'photo_finish':
      return { ...plain, proof: ACCOLADE_COPY.sameScore, figureNote: ACCOLADE_COPY.sameScoreLine };
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}

/** Every accolade in a finished contest, best first. */
export function boardAccolades(board: AccoladeBoard): Accolade[] {
  return (board.honors ?? [])
    .flatMap((honor): Accolade[] => {
      const { kind } = honor;
      // A hold always takes as long as it counts, so nobody holds the "fastest" one.
      if (!isAccoladeKind(kind) || (kind === 'fastest_set' && isHoldMetric(board.metric))) {
        return [];
      }

      return [
        {
          kind,
          userId: honor.userId,
          title: ACCOLADE_COPY.titles[kind],
          shareText: honor.shareText,
          ...readProof(board, honor, kind),
        },
      ];
    })
    .sort((left, right) => ACCOLADE_ORDER.indexOf(left.kind) - ACCOLADE_ORDER.indexOf(right.kind));
}

/** One each, their best, so the board stays easy to read. */
export function topAccoladeByUser(board: AccoladeBoard): ReadonlyMap<string, Accolade> {
  const best = new Map<string, Accolade>();
  for (const accolade of boardAccolades(board)) {
    if (!best.has(accolade.userId)) {
      best.set(accolade.userId, accolade);
    }
  }
  return best;
}
