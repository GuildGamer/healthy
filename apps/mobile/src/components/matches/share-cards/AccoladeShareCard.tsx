import type { MatchBoard } from '@product/client';
import { StyleSheet, View } from 'react-native';
import { compactValue } from '@/lib/compact-count';
import { ordinal } from '@/components/home/today-labels';
import type { Accolade } from '../accolades';
import { finishers } from '../result/result-plan';
import { accoladeCardColors, type CardColors } from './card-colors';
import { cardLabel } from './card-label';
import {
  CARD_DESIGN_WIDTH,
  CARD_FLOOR,
  CardBlock,
  type CardBlockShape,
  CardHeadline,
  type CardSize,
  CardStage,
} from './CardStage';

const LEAN = [0.11, 0.11] as const;
const ALONE: CardBlockShape = { x: 70, width: 220, top: 262, lid: 26, slant: LEAN };
const CLIMBED_TO: CardBlockShape = { x: 132, width: 214, top: 262, lid: 26, slant: LEAN };
const CLIMBED_FROM: CardBlockShape = { x: 14, width: 112, top: 340, lid: 16, slant: LEAN };
const JUST_BEHIND: CardBlockShape = { x: 16, width: 160, top: 284, lid: 26, slant: LEAN };
const JUST_AHEAD: CardBlockShape = { x: 184, width: 160, top: 276, lid: 24, slant: LEAN };

/** A title earned in the contest, in words. The block carries the proof; there is no badge. */
export function AccoladeShareCard({
  board,
  accolade,
  ...size
}: CardSize & { board: MatchBoard; accolade: Accolade }) {
  const scored = finishers(board.standings);
  const holder = scored.find((row) => row.userId === accolade.userId);
  if (!holder) {
    return null;
  }

  const colors = accoladeCardColors(board);
  const isClose = accolade.kind === 'photo_finish';
  const winner = scored[0];
  const shared = { cardWidth: size.width, ring: colors.ring };

  return (
    <CardStage
      {...size}
      colors={colors}
      raysY={240}
      testID={`accolade-share-card-${accolade.kind}`}
    >
      <CardHeadline
        colors={colors}
        detail={isClose ? accolade.figureNote : undefined}
        label={`${holder.displayName} · ${cardLabel(board)}`}
        size={isClose ? 50 : 54}
        title={accolade.title.replace(' ', '\n')}
        width={size.width}
      />
      {isClose && winner ? (
        <>
          <CardBlock
            {...shared}
            faceSize={66}
            figure={ordinal(holder.rank)}
            figureSize={50}
            paint={colors.you}
            person={holder}
            shape={JUST_BEHIND}
          />
          <CardBlock
            {...shared}
            faceSize={66}
            figure={ordinal(winner.rank)}
            figureSize={50}
            paint={colors.ahead}
            person={winner}
            shape={JUST_AHEAD}
          />
        </>
      ) : accolade.startedAt ? (
        <>
          <CardBlock
            {...shared}
            figure={accolade.startedAt}
            figureSize={26}
            paint={colors.behind}
            shape={CLIMBED_FROM}
          />
          <CardBlock
            {...shared}
            faceSize={76}
            figure={accolade.figure}
            figureSize={72}
            paint={colors.you}
            person={holder}
            shape={CLIMBED_TO}
          />
        </>
      ) : (
        <>
          {accolade.kind === 'first_score' ? (
            <EmptySpots colors={colors} width={size.width} />
          ) : null}
          <CardBlock
            {...shared}
            faceSize={76}
            figure={compactValue(accolade.figure)}
            figureSize={62}
            note={accolade.figureNote}
            paint={colors.you}
            person={holder}
            shape={ALONE}
          />
        </>
      )}
    </CardStage>
  );
}

/** First on the board: nobody was standing beside you yet. */
function EmptySpots({ colors, width }: { colors: CardColors; width: number }) {
  const s = width / CARD_DESIGN_WIDTH;
  return [5, 297].map((x) => (
    <View
      key={x}
      style={[
        styles.empty,
        {
          left: x * s,
          top: 330 * s,
          width: 58 * s,
          height: (CARD_FLOOR - 330 + 4) * s,
          borderColor: colors.behind.front,
          borderRadius: 6 * s,
          borderWidth: 2 * s,
        },
      ]}
    />
  ));
}

const styles = StyleSheet.create({
  empty: {
    position: 'absolute',
    borderStyle: 'dashed',
  },
});
