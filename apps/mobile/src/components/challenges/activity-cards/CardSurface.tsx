import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { BEATSET_WORD_PATH } from '@/components/icons';
import { G, Path } from 'react-native-svg';
import type { ShareCorners } from '../GymPhotoShareCard';
import { SHARE_POSTER_RADIUS } from '../share-poster-size';

/** Every card is drawn on this and scaled to the size it is asked for. */
export const CARD_WIDTH = 360;
export const CARD_HEIGHT = 450;

export type ActivityCardSize = { width: number; height: number; corners?: ShareCorners };

export function CardSurface({
  width,
  height,
  corners = 'round',
  color,
  label,
  children,
  testID,
}: ActivityCardSize & {
  color: string;
  /** What a screen reader says for the whole picture. */
  label: string;
  children: ReactNode;
  testID?: string;
}) {
  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="image"
      accessible
      style={[
        styles.card,
        {
          width,
          height,
          backgroundColor: color,
          borderRadius: corners === 'round' ? SHARE_POSTER_RADIUS : 0,
        },
      ]}
      testID={testID}
    >
      {children}
    </View>
  );
}

const WORD_BOX = { x: 4, y: 183, width: 215, height: 51 };

/** The "beatset" lettering, placed by its top left corner. */
export function CardWordmark({
  x,
  y,
  height,
  color,
}: {
  x: number;
  y: number;
  height: number;
  color: string;
}) {
  const scale = height / WORD_BOX.height;
  return (
    <G transform={`translate(${x} ${y}) scale(${scale}) translate(${-WORD_BOX.x} ${-WORD_BOX.y})`}>
      <Path d={BEATSET_WORD_PATH} fill={color} />
    </G>
  );
}

export function wordmarkWidth(height: number): number {
  return (height * WORD_BOX.width) / WORD_BOX.height;
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
});
