import { useEffect, useId } from 'react';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { rimDash, rimPointAt, sparklePath } from './badge-rim';
import {
  BADGE_ASPECT,
  BADGE_PROGRESS_PERIMETER,
  BADGE_PROGRESS_STROKE,
  BADGE_VIEW_BOX,
  badgeProgressPath,
  nextMetalStops,
} from './badge-svg';
import type { BadgeLevel } from './types';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const RIM_RUN_MS = 1400;
const SPARKLE_BREATH_MS = 1875;

interface BadgeNextRimProps {
  size: number;
  level: BadgeLevel;
  ratio: number;
  /** Only the badge in the middle draws the next metal. */
  active: boolean;
  reduceMotion: boolean;
}

/** The next metal running clockwise around the rim, then a sparkle where it stops. */
export function BadgeNextRim({ size, level, ratio, active, reduceMotion }: BadgeNextRimProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const drawn = useSharedValue(0);
  const sparkle = useSharedValue(0);
  const target = rimDash(ratio).visible / BADGE_PROGRESS_PERIMETER;
  const stops = nextMetalStops(level);
  const path = badgeProgressPath();
  const sparkleAt = rimPointAt(ratio);
  const star = sparklePath(sparkleAt);

  useEffect(() => {
    if (!active || target <= 0) {
      drawn.value = 0;
      sparkle.value = 0;
      return;
    }

    if (reduceMotion) {
      drawn.value = target;
      sparkle.value = 1;
      return;
    }

    drawn.value = 0;
    sparkle.value = 0;
    drawn.value = withTiming(target, { duration: RIM_RUN_MS, easing: Easing.out(Easing.cubic) });
    sparkle.value = withDelay(
      RIM_RUN_MS,
      withSequence(
        withTiming(1, { duration: 0 }),
        withRepeat(
          withSequence(
            withTiming(0.55, { duration: SPARKLE_BREATH_MS / 2, easing: Easing.inOut(Easing.sin) }),
            withTiming(1, { duration: SPARKLE_BREATH_MS / 2, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
          false,
        ),
      ),
    );
  }, [active, drawn, reduceMotion, sparkle, target]);

  const strokeProps = useAnimatedProps(() => ({
    strokeDasharray: `${drawn.value * BADGE_PROGRESS_PERIMETER} ${BADGE_PROGRESS_PERIMETER}`,
  }));

  const sparkleProps = useAnimatedProps(() => ({
    opacity: sparkle.value === 0 ? 0 : 1,
    transform: `translate(${sparkleAt.x} ${sparkleAt.y}) scale(${sparkle.value || 1}) translate(${-sparkleAt.x} ${-sparkleAt.y})`,
  }));

  if (!active || target <= 0) {
    return null;
  }

  const height = size / BADGE_ASPECT;
  const gradientId = `n${uid}`;

  return (
    <Svg
      height={height}
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0 }}
      viewBox={BADGE_VIEW_BOX}
      width={size}
    >
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0" stopColor={stops[0]} />
          <Stop offset="0.45" stopColor={stops[1]} />
          <Stop offset="1" stopColor={stops[2]} />
        </LinearGradient>
      </Defs>
      <AnimatedPath
        animatedProps={strokeProps}
        d={path}
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeLinejoin="round"
        strokeWidth={BADGE_PROGRESS_STROKE}
      />
      <AnimatedPath animatedProps={sparkleProps} d={star} fill="#FFFFFF" />
    </Svg>
  );
}
