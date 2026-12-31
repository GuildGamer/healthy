import type { MatchBoard } from '@product/client';
import { darkColors, fontWeight, radii } from '@product/brand';
import { StyleSheet, View } from 'react-native';
import { SharePosterText } from '@/components/challenges/SharePosterText';
import { ordinal } from '@/components/home/today-labels';
import { placeHeadline } from '../result/result-lines';
import { finishers } from '../result/result-plan';
import { placeCardColors } from './card-colors';
import { cardLabel } from './card-label';
import { CARD_DESIGN_WIDTH, CardBlock, CardHeadline, type CardSize, CardStage } from './CardStage';
import { placeLayout } from './place-layout';

const FACE = 68;
const CHIP_TOP = 253;

/** Your place, seen the way the ending showed it. It names you and nobody else. */
export function PlaceShareCard({ board, ...size }: CardSize & { board: MatchBoard }) {
  const layout = placeLayout(finishers(board.standings));
  if (!layout) {
    return null;
  }

  const colors = placeCardColors(board);
  const { title, detail } = placeHeadline({ ...board, isCompact: true });
  const { you, youShape, neighbours } = layout;
  const s = size.width / CARD_DESIGN_WIDTH;

  return (
    <CardStage {...size} colors={colors} raysY={212} testID="place-share-card">
      <CardHeadline
        colors={colors}
        detail={detail}
        label={cardLabel(board)}
        size={46}
        title={title}
        width={size.width}
      />
      {neighbours.map(({ standing, shape, isAhead }) => (
        <CardBlock
          cardWidth={size.width}
          faceSize={46}
          figure={ordinal(standing.rank)}
          figureSize={26}
          key={standing.userId}
          paint={isAhead ? colors.ahead : colors.behind}
          person={standing}
          shape={shape}
        />
      ))}
      <CardBlock
        cardWidth={size.width}
        faceGap={youShape.top - CHIP_TOP + 6}
        faceSize={FACE}
        figure={ordinal(you.rank)}
        figureSize={62}
        paint={colors.you}
        person={you}
        shape={youShape}
      >
        <View
          style={[
            styles.chipRow,
            { left: (youShape.x + youShape.width / 2 - 80) * s, top: CHIP_TOP * s, width: 160 * s },
          ]}
        >
          <View style={[styles.chip, { paddingHorizontal: 12 * s }]}>
            <SharePosterText
              numberOfLines={1}
              style={[styles.name, { fontSize: 15 * s, lineHeight: 26 * s }]}
            >
              {you.displayName}
            </SharePosterText>
          </View>
        </View>
      </CardBlock>
    </CardStage>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    position: 'absolute',
    alignItems: 'center',
  },
  chip: {
    maxWidth: '100%',
    borderRadius: radii.full,
    backgroundColor: darkColors.text,
  },
  name: {
    color: darkColors.background,
    fontWeight: fontWeight.semibold,
  },
});
