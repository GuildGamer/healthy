import { useEffect } from 'react';
import {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { BUMP_MS, POP_MS } from './constants';

/**
 * A short scale-up-and-settle. Pass a rising `trigger` to fire again.
 * Returns an animated style; with Reduce Motion it stays still.
 */
export function usePop(trigger: number, scale = 1.08) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || trigger <= 0) {
      progress.value = 0;
      return;
    }

    progress.value = 0;
    progress.value = withSequence(
      withTiming(1, { duration: POP_MS * 0.4, easing: Easing.out(Easing.cubic) }),
      withTiming(0, { duration: POP_MS * 0.6, easing: Easing.inOut(Easing.cubic) }),
    );
  }, [progress, reduceMotion, trigger]);

  return useAnimatedStyle(() => ({
    transform: [{ scale: 1 + (scale - 1) * progress.value }],
  }));
}

/** A gentler press-and-release for water glasses and face taps. */
export function useBump(trigger: number) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || trigger <= 0) {
      progress.value = 0;
      return;
    }

    progress.value = 0;
    progress.value = withSequence(
      withTiming(1, { duration: BUMP_MS * 0.45, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: BUMP_MS * 0.55, easing: Easing.in(Easing.quad) }),
    );
  }, [progress, reduceMotion, trigger]);

  return useAnimatedStyle(() => ({
    transform: [{ scale: 1 - 0.04 * progress.value }],
  }));
}
