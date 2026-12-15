import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, type TextStyle, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { ROLL_MS } from './constants';

type RollingNumberProps = {
  value: number;
  format?: (value: number) => string;
  style?: TextStyle;
  testID?: string;
};

/**
 * The old value rolls out and the new value rolls in. With Reduce Motion the
 * number simply changes.
 */
export function RollingNumber({
  value,
  format = String,
  style,
  testID,
}: RollingNumberProps) {
  const reduceMotion = useReduceMotion();
  const [displayed, setDisplayed] = useState({ from: value, to: value });
  const previous = useRef(value);
  const progress = useSharedValue(1);

  useEffect(() => {
    if (previous.current === value) {
      return;
    }

    if (reduceMotion) {
      previous.current = value;
      setDisplayed({ from: value, to: value });
      progress.value = 1;
      return;
    }

    setDisplayed({ from: previous.current, to: value });
    previous.current = value;
    progress.value = 0;
    progress.value = withTiming(1, {
      duration: ROLL_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, reduceMotion, value]);

  const outgoing = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [{ translateY: progress.value * -12 }],
  }));

  const incoming = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 12 }],
  }));

  if (reduceMotion || displayed.from === displayed.to) {
    return (
      <Text style={style} testID={testID}>
        {format(value)}
      </Text>
    );
  }

  return (
    <View style={styles.frame} testID={testID}>
      <Animated.Text style={[style, styles.layer, outgoing]}>
        {format(displayed.from)}
      </Animated.Text>
      <Animated.Text style={[style, styles.layer, incoming]}>
        {format(displayed.to)}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
  },
  layer: {
    // Second line sits on top of the first so the roll stays in one slot.
  },
});
