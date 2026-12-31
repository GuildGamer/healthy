import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { type WinBurstPiece, winBurstPose } from './win-burst';

interface WinBurstProps {
  pieces: readonly WinBurstPiece[];
  /** Milliseconds since the scene began; the burst starts at `startMs`. */
  clock: SharedValue<number>;
  startMs: number;
  /** Below this the pieces are gone. */
  floor: number;
  testID?: string;
}

/**
 * The big, many-coloured burst for winning a challenge, and for nothing else.
 * Everything smaller stays with `Confetti`. The caller leaves it out when
 * Reduce Motion is on.
 */
export function WinBurst({ pieces, clock, startMs, floor, testID }: WinBurstProps) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      testID={testID}
    >
      {pieces.map((piece) => (
        <Paper clock={clock} floor={floor} key={piece.id} piece={piece} startMs={startMs} />
      ))}
    </View>
  );
}

function Paper({
  piece,
  clock,
  startMs,
  floor,
}: {
  piece: WinBurstPiece;
  clock: SharedValue<number>;
  startMs: number;
  floor: number;
}) {
  const style = useAnimatedStyle(() => {
    const pose = winBurstPose(piece, clock.value - startMs);
    return {
      opacity: pose.isFlying && pose.y < floor ? 1 : 0,
      transform: [
        { translateX: pose.x },
        { translateY: pose.y },
        { rotateZ: `${piece.angle}deg` },
        { rotateX: `${pose.rotateX}deg` },
        { rotateY: `${pose.rotateY}deg` },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.paper,
        {
          width: piece.width,
          height: piece.height,
          marginLeft: -piece.width / 2,
          marginTop: -piece.height / 2,
          borderRadius: piece.radius,
          backgroundColor: piece.color,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  paper: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
