import { useEffect, useId } from 'react';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import {
  STICKER_SHINE_EVERY_MS,
  STICKER_SHINE_HEIGHT,
  STICKER_SHINE_OPACITY,
  STICKER_SHINE_SKEW,
  STICKER_SHINE_START_X,
  STICKER_SHINE_SWEEP_MS,
  STICKER_SHINE_TRAVEL,
  STICKER_SHINE_WIDTH,
  STICKER_SHINE_Y,
} from './constants';
import { STICKER_SHAPES, type StickerShape } from './sticker-shapes';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

interface StickerShineProps {
  shape: StickerShape;
  size: number;
  testID?: string;
}

/**
 * A white band that sweeps the sticker face every 3.75 s.
 * Off under Reduce Motion.
 */
export function StickerShine({ shape, size, testID = 'sticker-shine' }: StickerShineProps) {
  const reduceMotion = useReduceMotion();
  const clipId = `sticker-shine-${useId().replace(/:/g, '')}`;
  const cycle = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      cycle.value = 0;
      return;
    }

    cycle.value = 0;
    cycle.value = withRepeat(
      withTiming(1, { duration: STICKER_SHINE_EVERY_MS, easing: Easing.linear }),
      -1,
      false,
    );
  }, [cycle, reduceMotion]);

  const bandProps = useAnimatedProps(() => {
    const elapsedMs = cycle.value * STICKER_SHINE_EVERY_MS;
    const sweep = elapsedMs / STICKER_SHINE_SWEEP_MS;
    const isSweeping = sweep <= 1;

    return {
      x: STICKER_SHINE_START_X + Math.min(sweep, 1) * STICKER_SHINE_TRAVEL,
      opacity: isSweeping ? STICKER_SHINE_OPACITY : 0,
    };
  });

  if (reduceMotion) {
    return null;
  }

  return (
    <Svg
      height={size}
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0 }}
      testID={testID}
      viewBox="0 0 100 100"
      width={size}
    >
      <Defs>
        <ClipPath id={clipId}>
          <Path d={STICKER_SHAPES[shape]} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${clipId})`}>
        <AnimatedRect
          animatedProps={bandProps}
          fill="#FFFFFF"
          height={STICKER_SHINE_HEIGHT}
          transform={STICKER_SHINE_SKEW}
          width={STICKER_SHINE_WIDTH}
          y={STICKER_SHINE_Y}
        />
      </G>
    </Svg>
  );
}
