import type { BadgeBookEntry } from '@product/contract';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  runOnJS,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
} from 'react-native-reanimated';
import { badgeNumber } from './badge-number';
import { BADGE_ASPECT } from './badge-svg';
import { Badge } from './Badge';
import { BadgeClimb } from './BadgeClimb';
import {
  sheetBadgePose,
  sheetDistance,
  sheetMetalOpacity,
  sheetVisibleIndexes,
} from './sheet-swipe';
import { visualOf, type BadgeLevel } from './types';

interface BadgeSheetRowProps {
  entries: readonly BadgeBookEntry[];
  index: number;
  /** The badge the drawn window sits around. Trails `index` until the row rests. */
  drawCentre: number;
  /** Where the row is, in points. See `useBadgeSheetSwipe`. */
  offset: SharedValue<number>;
  reduceMotion: boolean;
  ratio: number | null;
  size: number;
  finished: boolean;
  accessibilityLabel: string;
  onSelect: (index: number) => void;
  onIncrement: () => void;
  onDecrement: () => void;
}

/** The badges move; the page does not. */
export function BadgeSheetRow({
  entries,
  index,
  drawCentre,
  offset,
  reduceMotion,
  ratio,
  size,
  finished,
  accessibilityLabel,
  onSelect,
  onIncrement,
  onDecrement,
}: BadgeSheetRowProps) {
  const height = size / BADGE_ASPECT;
  const visible = sheetVisibleIndexes(drawCentre, entries.length);

  return (
    <View
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="adjustable"
      accessible
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'increment') {
          onIncrement();
          return;
        }

        if (event.nativeEvent.actionName === 'decrement') {
          onDecrement();
        }
      }}
      style={[styles.row, { height }]}
      testID="badge-sheet-pages"
    >
      {visible.map((itemIndex) => {
        const entry = entries[itemIndex];
        if (!entry) {
          return null;
        }

        return (
          <SheetBadge
            offset={offset}
            entry={entry}
            index={itemIndex}
            key={entry.badge.id}
            onSelect={onSelect}
            ratio={itemIndex === index ? ratio : null}
            reduceMotion={reduceMotion}
            finished={itemIndex === index && finished}
            size={size}
          />
        );
      })}
    </View>
  );
}

/** Redraws only when its own badge changes, never because another one was centred. */
const SheetBadge = memo(function SheetBadge({
  entry,
  index,
  offset,
  ratio,
  reduceMotion,
  finished,
  size,
  onSelect,
}: {
  entry: BadgeBookEntry;
  index: number;
  offset: SharedValue<number>;
  ratio: number | null;
  reduceMotion: boolean;
  finished: boolean;
  size: number;
  onSelect: (index: number) => void;
}) {
  const visual = visualOf(entry.badge);
  const level = asLevel(entry.level);
  const state = entry.earnedAt ? 'earned' : 'locked';
  const number = badgeNumber(visual, level, state, entry.count);
  const height = size / BADGE_ASPECT;
  const shine = finished && state === 'earned';
  // Drawn the same way in the middle and beside it, so becoming the middle
  // badge only adds the next metal and never swaps the badge itself.
  const canClimb = entry.badge.levels != null && level < 3;
  const metalOpacity = useDerivedValue(() => sheetMetalOpacity(sheetDistance(index, offset.value)));
  // The middle badge changes on release, while the last one is still in view.
  // It keeps its metal until that has faded, so the bronze never blinks out.
  const [heldRatio, setHeldRatio] = useState(ratio);
  if (ratio !== null && ratio !== heldRatio) {
    setHeldRatio(ratio);
  }
  const isMiddle = ratio !== null;
  useAnimatedReaction(
    () => metalOpacity.value === 0 && !isMiddle,
    (isGone, wasGone) => {
      if (isGone && !wasGone) {
        runOnJS(setHeldRatio)(null);
      }
    },
    [isMiddle],
  );
  const poseStyle = useAnimatedStyle(() => {
    const pose = sheetBadgePose(sheetDistance(index, offset.value), reduceMotion);
    return {
      opacity: pose.opacity,
      transform: [
        { translateX: pose.translateX },
        { translateY: pose.translateY },
        { rotate: `${pose.rotateDeg}deg` },
        { scale: pose.scale },
      ],
    };
  });

  return (
    <Animated.View style={[styles.badge, { width: size, height }, poseStyle]}>
      <Pressable onPress={() => onSelect(index)} style={{ width: size, height }}>
        {canClimb ? (
          <BadgeClimb
            badge={visual}
            level={level}
            number={number}
            metalOpacity={metalOpacity}
            ratio={ratio ?? heldRatio ?? 0}
            reduceMotion={reduceMotion}
            size={size}
            state={state}
          />
        ) : (
          <Badge
            count={entry.count}
            level={level}
            shine={shine}
            size={size}
            state={state}
            badge={visual}
          />
        )}
      </Pressable>
    </Animated.View>
  );
});

function asLevel(level: number): BadgeLevel {
  if (level === 1 || level === 2 || level === 3) {
    return level;
  }

  return 0;
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  badge: {
    position: 'absolute',
  },
});
