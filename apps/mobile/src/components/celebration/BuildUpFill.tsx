import { useEffect, useRef } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { playBuildUpHaptic, playDoneHaptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { BUILD_UP_FILL_MS, BUILD_UP_SWELL_MS } from './constants';
import { leftOriginTranslateX } from './left-origin-translate';

type BuildUpFillProps = {
  /** 0 to 1. */
  fill: number;
  color: string;
  /** Colour the bar sweeps to when it reaches full. Defaults to `color`. */
  doneColor?: string;
  /** Fires build-up haptics as the fill crosses thresholds. */
  withHaptics?: boolean;
  /** Fires Done when fill first reaches 1. */
  withDoneHaptic?: boolean;
  style?: ViewStyle;
  testID?: string;
};

/**
 * Animates a bar's width, swells at full, and optionally sweeps to the done
 * colour with a tick disc at the end.
 */
export function BuildUpFill({
  fill,
  color,
  doneColor,
  withHaptics = false,
  withDoneHaptic = false,
  style,
  testID,
}: BuildUpFillProps) {
  const reduceMotion = useReduceMotion();
  const clamped = Math.min(Math.max(fill, 0), 1);
  const progress = useSharedValue(reduceMotion ? clamped : 0);
  const swell = useSharedValue(1);
  const done = useSharedValue(clamped >= 1 ? 1 : 0);
  const trackWidth = useSharedValue(0);
  const lastHaptic = useRef(0);
  const playedDone = useRef(false);
  const endColor = doneColor ?? color;

  useEffect(() => {
    if (reduceMotion) {
      progress.value = clamped;
      done.value = clamped >= 1 ? 1 : 0;
      swell.value = 1;
      if (withDoneHaptic && clamped >= 1 && !playedDone.current) {
        playedDone.current = true;
        void playDoneHaptic();
      }
      return;
    }

    progress.value = withTiming(clamped, {
      duration: BUILD_UP_FILL_MS,
      easing: Easing.out(Easing.cubic),
    });

    if (withHaptics && clamped > lastHaptic.current + 0.05) {
      lastHaptic.current = clamped;
      void playBuildUpHaptic(clamped);
    }

    if (clamped >= 1) {
      done.value = withTiming(1, { duration: BUILD_UP_SWELL_MS });
      swell.value = withSequence(
        withTiming(1.08, { duration: BUILD_UP_SWELL_MS * 0.45 }),
        withTiming(1, { duration: BUILD_UP_SWELL_MS * 0.55 }),
      );
      if (withDoneHaptic && !playedDone.current) {
        playedDone.current = true;
        void playDoneHaptic();
      }
      return;
    }

    done.value = 0;
    playedDone.current = false;
  }, [clamped, done, progress, reduceMotion, swell, withDoneHaptic, withHaptics]);

  const fillStyle = useAnimatedStyle(() => {
    const width = trackWidth.value;
    const scaleX = width > 0 ? progress.value : 0;
    return {
      transform: [
        { scaleX },
        { translateX: leftOriginTranslateX(width, scaleX) },
        { scaleY: swell.value },
      ],
      backgroundColor: interpolateColor(done.value, [0, 1], [color, endColor]),
    };
  });

  function onTrackLayout(event: LayoutChangeEvent) {
    trackWidth.value = event.nativeEvent.layout.width;
  }

  const tickStyle = useAnimatedStyle(() => ({
    opacity: done.value,
    transform: [{ scale: done.value }],
  }));

  return (
    <View onLayout={onTrackLayout} style={[styles.track, style]} testID={testID}>
      <Animated.View style={[styles.fill, fillStyle]} />
      <Animated.View style={[styles.tick, { backgroundColor: endColor }, tickStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  fill: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
  },
  tick: {
    position: 'absolute',
    right: -1,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
