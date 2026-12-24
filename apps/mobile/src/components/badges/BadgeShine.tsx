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
  BADGE_SHINE_EVERY_MS,
  BADGE_SHINE_HEIGHT,
  BADGE_SHINE_OPACITY,
  BADGE_SHINE_SKEW,
  BADGE_SHINE_START_X,
  BADGE_SHINE_SWEEP_MS,
  BADGE_SHINE_TRAVEL,
  BADGE_SHINE_WIDTH,
  BADGE_SHINE_Y,
} from './constants';
import { BADGE_SHAPES, type BadgeShape } from './badge-shapes';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

interface BadgeShineProps {
  shape: BadgeShape;
  size: number;
  testID?: string;
}

/**
 * A white band that sweeps the badge face every 3.75 s.
 * Off under Reduce Motion.
 */
export function BadgeShine({ shape, size, testID = 'badge-shine' }: BadgeShineProps) {
  const reduceMotion = useReduceMotion();
  const clipId = `badge-shine-${useId().replace(/:/g, '')}`;
  const cycle = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      cycle.value = 0;
      return;
    }

    cycle.value = 0;
    cycle.value = withRepeat(
      withTiming(1, { duration: BADGE_SHINE_EVERY_MS, easing: Easing.linear }),
      -1,
      false,
    );
  }, [cycle, reduceMotion]);

  const bandProps = useAnimatedProps(() => {
    const elapsedMs = cycle.value * BADGE_SHINE_EVERY_MS;
    const sweep = elapsedMs / BADGE_SHINE_SWEEP_MS;
    const isSweeping = sweep <= 1;

    return {
      x: BADGE_SHINE_START_X + Math.min(sweep, 1) * BADGE_SHINE_TRAVEL,
      opacity: isSweeping ? BADGE_SHINE_OPACITY : 0,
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
          <Path d={BADGE_SHAPES[shape]} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${clipId})`}>
        <AnimatedRect
          animatedProps={bandProps}
          fill="#FFFFFF"
          height={BADGE_SHINE_HEIGHT}
          transform={BADGE_SHINE_SKEW}
          width={BADGE_SHINE_WIDTH}
          y={BADGE_SHINE_Y}
        />
      </G>
    </Svg>
  );
}
