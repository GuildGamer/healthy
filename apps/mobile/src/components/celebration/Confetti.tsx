import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import {
  buildConfettiPieces,
  type ConfettiPiece,
  confettiPose,
} from './confetti-pieces';
import {
  CONFETTI_BURST_COUNT,
  CONFETTI_CHEER_COUNT,
  CONFETTI_MS,
} from './constants';

export type ConfettiBurstKind = 'full' | 'cheer';

type ConfettiProps = {
  /** Increments to fire another burst from the same mount. */
  burstKey: number;
  colors: readonly string[];
  kind?: ConfettiBurstKind;
  seed?: number;
  /** Origin inside the overlay, in points from top-left of the overlay. */
  origin?: { x: number; y: number };
  testID?: string;
};

/**
 * Light confetti that bursts from a source point and is gone under a second.
 * Off entirely when Reduce Motion is on.
 */
export function Confetti({
  burstKey,
  colors,
  kind = 'full',
  seed = 1,
  origin = { x: 0, y: 0 },
  testID = 'confetti',
}: ConfettiProps) {
  const reduceMotion = useReduceMotion();
  const count = kind === 'cheer' ? CONFETTI_CHEER_COUNT : CONFETTI_BURST_COUNT;
  const pieces = useMemo(
    () =>
      reduceMotion || burstKey <= 0
        ? []
        : buildConfettiPieces({ count, colors, seed: seed + burstKey }),
    [burstKey, colors, count, reduceMotion, seed],
  );

  if (pieces.length === 0) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.overlay} testID={testID}>
      {pieces.map((piece) => (
        <ConfettiParticle key={`${burstKey}-${piece.id}`} origin={origin} piece={piece} />
      ))}
    </View>
  );
}

function ConfettiParticle({
  piece,
  origin,
}: {
  piece: ConfettiPiece;
  origin: { x: number; y: number };
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withTiming(1, {
      duration: CONFETTI_MS,
      easing: Easing.linear,
    });
  }, [progress]);

  const style = useAnimatedStyle(() => {
    const elapsed = progress.value * CONFETTI_MS;
    const pose = confettiPose(piece, elapsed);
    return {
      opacity: pose.opacity,
      transform: [
        { translateX: origin.x + pose.x },
        { translateY: origin.y + pose.y },
        { rotate: `${pose.rotation}deg` },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        {
          width: piece.width,
          height: piece.height,
          backgroundColor: piece.color,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'visible',
  },
  piece: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderRadius: 1,
  },
});
