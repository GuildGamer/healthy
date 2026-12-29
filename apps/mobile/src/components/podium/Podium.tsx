import { fontSize, fontWeight, HALF_BEAT_MS, lineHeight, popSpring, radii } from '@product/brand';
import { type ReactNode, useEffect } from 'react';
import {
  type AccessibilityActionEvent,
  type AccessibilityActionInfo,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { type Theme, useThemedStyles } from '@/theme';
import type { PodiumColor } from './podium-colors';
import { type PodiumSide, podiumHeights, podiumSlots } from './podium-layout';
import { PodiumBlock } from './PodiumBlock';
import { PodiumRays } from './PodiumRays';

const PAGE_GUTTER = 20;
const GAP = 2;
const MAX_WIDTH = 420;
const MAX_COLUMN = 150;
const FIRST_FACE = 64;
const FACE = 52;
const RISE = 90;
/** Behind the winner's block, so the point where the rays meet never shows. */
const RAYS_CENTER_Y = 195;
const MAX_TEXT_SCALE = 1.2;

export interface PodiumPlace {
  key: string;
  rank: number;
  name: string;
  isYou: boolean;
  /** Sets the block's height against the leader's. */
  score: number;
  scoreLabel: string;
  renderFace: (size: number, color: PodiumColor) => ReactNode;
  /** Beside the name, such as a pinned badge. */
  nameMark?: ReactNode;
  /** Under the score, such as "syncing". */
  note?: ReactNode;
  accessibilityLabel: string;
  accessibilityHint?: string;
  accessibilityActions?: AccessibilityActionInfo[];
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
  onPress?: () => void;
  testID?: string;
}

/** The top three, in rank order, on blocks as tall as their scores. */
export function Podium({
  places,
  colors,
  testID,
}: {
  places: readonly PodiumPlace[];
  colors: readonly PodiumColor[];
  testID?: string;
}) {
  const styles = useThemedStyles(createStyles);
  const { width: screenWidth } = useWindowDimensions();
  const slots = podiumSlots(places.length);
  const heights = podiumHeights(places.map((place) => place.score));
  const available = Math.min(screenWidth - PAGE_GUTTER * 2, MAX_WIDTH);
  const columnWidth = Math.min(
    (available - GAP * (slots.length - 1)) / Math.max(slots.length, 1),
    MAX_COLUMN,
  );

  return (
    <View style={styles.podium} testID={testID}>
      <PodiumRays centerY={RAYS_CENTER_Y} />
      {slots.map(({ index, side }) => {
        const place = places[index];
        const color = colors[index];
        if (!place || !color) {
          return null;
        }

        return (
          <PodiumColumn
            color={color}
            frontHeight={heights[index] ?? 0}
            isFirst={index === 0}
            key={place.key}
            place={place}
            riseOrder={places.length - 1 - index}
            side={side}
            width={columnWidth}
          />
        );
      })}
    </View>
  );
}

/** Blocks arrive last place first, half a beat apart, so the winner lands last. */
function useRise(order: number) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      progress.value = 1;
      return;
    }

    progress.value = withDelay(order * HALF_BEAT_MS, withSpring(1, popSpring));
    // Plays once, when the podium first appears; a new rank must not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, reduceMotion]);

  return useAnimatedStyle(() => ({
    opacity: Math.min(progress.value * 2, 1),
    transform: [{ translateY: RISE * (1 - progress.value) }],
  }));
}

function PodiumColumn({
  place,
  color,
  side,
  width,
  frontHeight,
  isFirst,
  riseOrder,
}: {
  place: PodiumPlace;
  color: PodiumColor;
  side: PodiumSide;
  width: number;
  frontHeight: number;
  isFirst: boolean;
  riseOrder: number;
}) {
  const styles = useThemedStyles(createStyles);
  const riseStyle = useRise(riseOrder);

  return (
    <Animated.View style={[{ width }, riseStyle]}>
      <Pressable
        accessibilityActions={place.accessibilityActions}
        accessibilityHint={place.accessibilityHint}
        accessibilityLabel={place.accessibilityLabel}
        accessibilityRole={place.onPress ? 'button' : undefined}
        accessible
        disabled={!place.onPress}
        onAccessibilityAction={place.onAccessibilityAction}
        onPress={place.onPress}
        style={({ pressed }) => [styles.column, pressed ? styles.pressed : null]}
        testID={place.testID}
      >
        {place.renderFace(isFirst ? FIRST_FACE : FACE, color)}
        <View style={styles.nameRow}>
          <View style={place.isYou ? styles.youChip : styles.nameBox}>
            <Text
              maxFontSizeMultiplier={MAX_TEXT_SCALE}
              numberOfLines={1}
              style={[
                styles.name,
                isFirst ? styles.nameFirst : null,
                place.isYou ? styles.youText : null,
              ]}
            >
              {place.name}
            </Text>
          </View>
          {place.nameMark}
        </View>
        <Text
          adjustsFontSizeToFit
          maxFontSizeMultiplier={MAX_TEXT_SCALE}
          minimumFontScale={0.8}
          numberOfLines={1}
          style={styles.score}
        >
          {place.scoreLabel}
        </Text>
        {place.note}
        <View style={styles.block}>
          <PodiumBlock
            color={color}
            frontHeight={frontHeight}
            isFirst={isFirst}
            place={place.rank}
            side={side}
            width={width}
          />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    podium: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'center',
      gap: GAP,
      marginTop: 12,
      marginBottom: 8,
    },
    column: {
      alignItems: 'center',
    },
    pressed: {
      opacity: 0.8,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      maxWidth: '100%',
      marginTop: 8,
      paddingHorizontal: 4,
    },
    nameBox: {
      flexShrink: 1,
    },
    name: {
      color: theme.colors.text,
      fontSize: fontSize.row,
      fontWeight: fontWeight.medium,
      lineHeight: lineHeight.row,
    },
    nameFirst: {
      fontWeight: fontWeight.semibold,
    },
    youChip: {
      paddingHorizontal: 9,
      borderRadius: radii.full,
      backgroundColor: theme.colors.text,
    },
    youText: {
      color: theme.colors.background,
      fontWeight: fontWeight.semibold,
    },
    score: {
      color: theme.colors.muted,
      fontSize: fontSize.meta,
      lineHeight: lineHeight.meta,
      paddingHorizontal: 4,
    },
    block: {
      marginTop: 10,
    },
  });
