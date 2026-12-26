import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  interpolate,
  Extrapolation,
  type SharedValue,
  useAnimatedProps,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import {
  RIM_EDGE_OUTLINE,
  RIM_LIP_OUTLINE,
  RIM_OUTLINE,
  rimHighlightPath,
  rimSlicePath,
} from './badge-rim';
import { BADGE_ASPECT, BADGE_VIEW_BOX, METAL, nextMetalLevel } from './badge-svg';
import { rimLandingSweep, rimSweep } from './rim-light';
import type { BadgeLevel } from './types';
import type { RimLight } from './useRimLight';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

/** Bright leading edge: slices of white, stacked so they build up smoothly at the tip. */
const TIP_DEGREES = 26;
const TIP_SLICES = Array.from({ length: 10 }, (_, index) => ({
  degrees: TIP_DEGREES * (1 - index / 10),
  opacity: 0.06 + index * 0.02,
}));
const TIP_FADE_MS = 260;

/** The sweeping light: one wide soft band and a thin one ahead of it. */
const SWEEP_BANDS = [
  { x: 18, width: 44 },
  { x: 66, width: 12 },
] as const;

interface BadgeNextRimProps {
  size: number;
  level: BadgeLevel;
  /** Where the new metal stops, in degrees from the top corner. */
  target: number;
  light: RimLight;
}

/**
 * The next metal over the current one: rim, deep edge, lit top edge and lip,
 * all cut at the same angle, with the light that runs along it. Drawn between
 * the badge's own rim and its face.
 */
export function BadgeNextRim({ size, level, target, light }: BadgeNextRimProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const metal = METAL[nextMetalLevel(level)];
  const metalId = `n${uid}`;
  const sheenId = `h${uid}`;
  const clipId = `k${uid}`;
  const { angle, sinceLanding, sinceSweep } = light;

  const edgeProps = useAnimatedProps(() => ({ d: rimSlicePath(RIM_EDGE_OUTLINE, 0, angle.value) }));
  const rimProps = useAnimatedProps(() => ({ d: rimSlicePath(RIM_OUTLINE, 0, angle.value) }));
  const highlightProps = useAnimatedProps(() => ({ d: rimHighlightPath(angle.value) }));
  const lipProps = useAnimatedProps(() => ({ d: rimSlicePath(RIM_LIP_OUTLINE, 0, angle.value) }));

  return (
    <Svg
      height={size / BADGE_ASPECT}
      pointerEvents="none"
      style={styles.layer}
      testID="badge-next-rim"
      viewBox={BADGE_VIEW_BOX}
      width={size}
    >
      <Defs>
        {/* Fixed to the badge, not to the slice, so the metal does not shift as it grows. */}
        <LinearGradient
          gradientUnits="userSpaceOnUse"
          id={metalId}
          x1={14.49}
          x2={42.13}
          y1={9}
          y2={88.81}
        >
          <Stop offset="0" stopColor={metal[0]} />
          <Stop offset="0.45" stopColor={metal[1]} />
          <Stop offset="1" stopColor={metal[2]} />
        </LinearGradient>
        <LinearGradient id={sheenId} x1="0" x2="1" y1="0" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.95} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
        <ClipPath id={clipId}>
          <Path d={rimSlicePath(RIM_OUTLINE, 0, target)} />
        </ClipPath>
      </Defs>
      <AnimatedPath animatedProps={edgeProps} fill={metal[3]} />
      <AnimatedPath animatedProps={rimProps} fill={`url(#${metalId})`} />
      <AnimatedPath
        animatedProps={highlightProps}
        fill="none"
        stroke="#FFFFFF"
        strokeLinejoin="round"
        strokeOpacity={0.35}
        strokeWidth={1.4}
      />
      {TIP_SLICES.map((slice) => (
        <TipSlice
          angle={angle}
          degrees={slice.degrees}
          key={slice.degrees}
          opacity={slice.opacity}
          sinceLanding={sinceLanding}
          target={target}
        />
      ))}
      <G clipPath={`url(#${clipId})`}>
        <G origin="50, 50" rotation={24}>
          {SWEEP_BANDS.map((band) => (
            <SweepBand
              fill={`url(#${sheenId})`}
              key={band.x}
              restX={band.x}
              sinceLanding={sinceLanding}
              sinceSweep={sinceSweep}
              width={band.width}
            />
          ))}
        </G>
      </G>
      <AnimatedPath animatedProps={lipProps} fill={metal[3]} />
    </Svg>
  );
}

function TipSlice({
  angle,
  degrees,
  opacity,
  sinceLanding,
  target,
}: {
  angle: SharedValue<number>;
  degrees: number;
  opacity: number;
  sinceLanding: SharedValue<number>;
  target: number;
}) {
  const props = useAnimatedProps(() => {
    const isResting = angle.value >= target && sinceLanding.value <= 0;
    const fade = interpolate(sinceLanding.value, [0, TIP_FADE_MS], [1, 0], Extrapolation.CLAMP);
    return {
      d: rimSlicePath(RIM_OUTLINE, Math.max(0, angle.value - degrees), angle.value),
      // Resting before any landing means Reduce Motion: no light at all.
      fillOpacity: isResting ? 0 : opacity * fade,
    };
  });

  return <AnimatedPath animatedProps={props} fill="#FFFFFF" />;
}

function SweepBand({
  restX,
  width,
  fill,
  sinceLanding,
  sinceSweep,
}: {
  restX: number;
  width: number;
  fill: string;
  sinceLanding: SharedValue<number>;
  sinceSweep: SharedValue<number>;
}) {
  const props = useAnimatedProps(() => {
    const travel = rimLandingSweep(sinceLanding.value) ?? rimSweep(sinceSweep.value);
    return { x: restX + (travel ?? 0), opacity: travel === null ? 0 : 1 };
  });

  return <AnimatedRect animatedProps={props} fill={fill} height={170} width={width} y={-30} />;
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, top: 0 },
});
