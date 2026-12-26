import type { BadgeBookEntry } from '@product/contract';
import { useId } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, type GestureType } from 'react-native-gesture-handler';
import { SvgXml } from 'react-native-svg';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { badgeNumber } from './badge-number';
import { BADGE_ASPECT, badgeFaceSvg, badgeRimSvg } from './badge-svg';
import { Badge } from './Badge';
import { BadgeNextRim } from './BadgeNextRim';
import { SHEET_BADGE_SIZE, sheetBadgePose, sheetDistance, sheetVisibleIndexes } from './sheet-swipe';
import { visualOf, type BadgeLevel } from './types';

interface BadgeSheetRowProps {
  entries: readonly BadgeBookEntry[];
  index: number;
  dragX: SharedValue<number>;
  gesture: GestureType;
  reduceMotion: boolean;
  ratio: number | null;
  accessibilityLabel: string;
  onSelect: (index: number) => void;
  onIncrement: () => void;
  onDecrement: () => void;
}

/** The badges move; the page does not. */
export function BadgeSheetRow({
  entries,
  index,
  dragX,
  gesture,
  reduceMotion,
  ratio,
  accessibilityLabel,
  onSelect,
  onIncrement,
  onDecrement,
}: BadgeSheetRowProps) {
  const height = SHEET_BADGE_SIZE / BADGE_ASPECT;
  const visible = sheetVisibleIndexes(index, entries.length, 0);

  return (
    <GestureDetector gesture={gesture}>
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
              centred={itemIndex === index}
              dragX={dragX}
              entry={entry}
              index={itemIndex}
              key={entry.badge.id}
              onPress={() => onSelect(itemIndex)}
              ratio={itemIndex === index ? ratio : null}
              reduceMotion={reduceMotion}
              centre={index}
            />
          );
        })}
      </View>
    </GestureDetector>
  );
}

function SheetBadge({
  entry,
  index,
  centre,
  dragX,
  centred,
  ratio,
  reduceMotion,
  onPress,
}: {
  entry: BadgeBookEntry;
  index: number;
  centre: number;
  dragX: SharedValue<number>;
  centred: boolean;
  ratio: number | null;
  reduceMotion: boolean;
  onPress: () => void;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const visual = visualOf(entry.badge);
  const level = asLevel(entry.level);
  const state = entry.earnedAt ? 'earned' : 'locked';
  const number = badgeNumber(visual, level, state, entry.count);
  const height = SHEET_BADGE_SIZE / BADGE_ASPECT;
  const shine = centred && state === 'earned' && entry.badge.levels !== null && level === 3;
  const poseStyle = useAnimatedStyle(() => {
    const pose = sheetBadgePose(sheetDistance(index, centre, dragX.value), reduceMotion);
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
    <Animated.View style={[styles.badge, { width: SHEET_BADGE_SIZE, height }, poseStyle]}>
      <Pressable onPress={onPress} style={{ width: SHEET_BADGE_SIZE, height }}>
        {centred && ratio != null && entry.badge.levels ? (
          <View style={{ width: SHEET_BADGE_SIZE, height }}>
            <SvgXml height={height} width={SHEET_BADGE_SIZE} xml={badgeRimSvg({ id: visual.id, group: visual.group, state, level, number, uid: `${uid}r` })} />
            <BadgeNextRim
              active
              level={level}
              ratio={ratio}
              reduceMotion={reduceMotion}
              size={SHEET_BADGE_SIZE}
            />
            <SvgXml
              height={height}
              style={styles.face}
              width={SHEET_BADGE_SIZE}
              xml={badgeFaceSvg({ id: visual.id, group: visual.group, state, level, number, uid: `${uid}f` })}
            />
          </View>
        ) : (
          <Badge
            count={entry.count}
            level={level}
            shine={shine || (centred && state === 'earned' && entry.badge.levels === null)}
            size={SHEET_BADGE_SIZE}
            state={state}
            badge={visual}
          />
        )}
      </Pressable>
    </Animated.View>
  );
}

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
  face: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
