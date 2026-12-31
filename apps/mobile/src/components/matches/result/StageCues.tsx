import { type ReactNode, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { RayBurst } from '@/components/podium';
import { followPose, slamPose } from './landing-motion';

/** A moment on one of the stage's clocks. */
export type StageCue = { clock: SharedValue<number>; at: number };

/** Rewinding starts this far past the end of the move, where everything has landed. */
const REWIND_LEAD_MS = 660;

/**
 * Milliseconds since `isRunning` turned true, up to `lengthMs`. Everything on
 * the stage is drawn from a clock, so the parts can never drift apart. Turned
 * off, it runs back to 0, ready to play again.
 */
export function useStageClock({
  isRunning,
  lengthMs,
  isStill,
  isHurried = false,
  isSettled = false,
  rewindMs = 0,
}: {
  isRunning: boolean;
  lengthMs: number;
  /** Reduce Motion: straight to the end. */
  isStill: boolean;
  /** An early tap: catch up at once. */
  isHurried?: boolean;
  /** Opened after the fact: starts at the end. */
  isSettled?: boolean;
  /** How long it takes to run back. */
  rewindMs?: number;
}): SharedValue<number> {
  const clock = useSharedValue((isStill || isSettled) && isRunning ? lengthMs : 0);

  useEffect(() => {
    if (!isRunning && isStill) {
      clock.value = 0;
      return;
    }

    if (!isRunning) {
      clock.value = Math.min(clock.value, rewindMs + REWIND_LEAD_MS);
      clock.value = withTiming(0, { duration: rewindMs, easing: Easing.linear });
      return;
    }

    clock.value = isStill
      ? lengthMs
      : withTiming(lengthMs, {
          duration: isHurried ? 180 : lengthMs,
          easing: Easing.linear,
        });
  }, [clock, isHurried, isRunning, isStill, lengthMs, rewindMs]);

  return clock;
}

/** A headline comes down onto the page. */
export function Slam({ cue, children }: { cue: StageCue | null; children: ReactNode }) {
  return cue ? <Slamming cue={cue}>{children}</Slamming> : <View>{children}</View>;
}

function Slamming({ cue, children }: { cue: StageCue; children: ReactNode }) {
  const { clock, at } = cue;
  const style = useAnimatedStyle(() => {
    const pose = slamPose(clock.value - at);
    return { opacity: pose.opacity, transform: [{ scale: pose.scale }] };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** The quiet line after it. */
export function Follow({ cue, children }: { cue: StageCue | null; children: ReactNode }) {
  return cue ? <Following cue={cue}>{children}</Following> : <View>{children}</View>;
}

function Following({ cue, children }: { cue: StageCue; children: ReactNode }) {
  const { clock, at } = cue;
  const style = useAnimatedStyle(() => {
    const pose = followPose(clock.value - at);
    return { opacity: pose.opacity, transform: [{ translateY: pose.y }] };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

export type RaysPose = { opacity: number; scale: number; turn: number };

/** Rays that turn and open up as the stage does. */
export function StageRays({
  centerX,
  centerY,
  radius,
  color,
  opacity,
  clock,
  pose,
}: {
  centerX: number;
  centerY: number;
  radius: number;
  color: string;
  opacity?: number;
  clock: SharedValue<number>;
  /** A worklet: where the rays are at this moment. */
  pose: (ms: number) => RaysPose;
}) {
  const style = useAnimatedStyle(() => {
    const now = pose(clock.value);
    return {
      opacity: now.opacity,
      transform: [{ rotate: `${now.turn}deg` }, { scale: now.scale }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.floating, { left: centerX - radius, top: centerY - radius }, style]}
    >
      <RayBurst color={color} opacity={opacity} radius={radius} />
    </Animated.View>
  );
}

const RING_SIZE = 420;
const RING_MS = 640;

/** One ring thrown out by a landing. */
export function ShockRing({
  centerX,
  centerY,
  color,
  cue,
}: {
  centerX: number;
  centerY: number;
  color: string;
  cue: StageCue;
}) {
  const { clock, at } = cue;
  const style = useAnimatedStyle(() => {
    const p = (clock.value - at) / RING_MS;
    const out = 1 - (1 - p) ** 3;
    return {
      opacity: p <= 0 || p >= 1 ? 0 : 0.9 * (1 - out),
      transform: [{ scale: 0.12 + 0.88 * out }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.floating,
        styles.ring,
        { left: centerX - RING_SIZE / 2, top: centerY - RING_SIZE / 2, borderColor: color },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  floating: {
    position: 'absolute',
  },
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 5,
  },
});
