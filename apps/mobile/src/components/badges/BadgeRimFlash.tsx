import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { rimFlashPoint } from './badge-rim';
import { nextMetalLevel } from './badge-svg';
import { rimIdleFlash, rimLandingFlash, type RimFlash } from './rim-light';
import type { BadgeLevel } from './types';
import type { RimLight } from './useRimLight';

/** Half the drawing, in badge units: the star's long rays reach 20. */
const REACH = 22;
const GLOW_RADIUS = 19;
const STAR = starPath(20, 0.04, 0.72);
const SMALL_STAR = starPath(8, 0.13, 1);

/** The glow takes the new metal's warmth, so the flash still reads on the light page. */
const GLOW: Readonly<Record<1 | 2 | 3, { near: string; far: string }>> = {
  1: { near: '#FFE9CF', far: '#FF9A4A' },
  2: { near: '#F1F6FF', far: '#8FA9D6' },
  3: { near: '#FFE9CF', far: '#FF9F0A' },
};

interface BadgeRimFlashProps {
  size: number;
  level: BadgeLevel;
  target: number;
  light: RimLight;
}

/** The flash where the new metal stops. It comes and goes; nothing is left on the rim. */
export function BadgeRimFlash({ size, level, target, light }: BadgeRimFlashProps) {
  const glowId = `g${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const glow = GLOW[nextMetalLevel(level)];
  const { sinceLanding, sinceSweep } = light;
  const unit = size / 100;
  const at = rimFlashPoint(target);
  const box = REACH * 2 * unit;
  const place = {
    // The drawing's box starts at y = -2.
    left: (at.x - REACH) * unit,
    top: (at.y + 2 - REACH) * unit,
    width: box,
    height: box,
  };

  const glowStyle = useAnimatedStyle(() => {
    const flash = currentFlash(sinceLanding, sinceSweep);
    return { opacity: flash.glowOpacity, transform: [{ scale: flash.glowScale }] };
  });
  const starStyle = useAnimatedStyle(() => {
    const flash = currentFlash(sinceLanding, sinceSweep);
    return {
      opacity: flash.starOpacity,
      transform: [{ scale: flash.starScale }, { rotate: `${flash.starTurn}deg` }],
    };
  });
  const viewBox = `${-REACH} ${-REACH} ${REACH * 2} ${REACH * 2}`;

  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.flash, place, glowStyle]}>
        <Svg height={box} viewBox={viewBox} width={box}>
          <Defs>
            <RadialGradient cx="50%" cy="50%" id={glowId} r="50%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
              <Stop offset="0.22" stopColor={glow.near} stopOpacity={0.7} />
              <Stop offset="0.55" stopColor={glow.far} stopOpacity={0.26} />
              <Stop offset="1" stopColor={glow.far} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={0} cy={0} fill={`url(#${glowId})`} r={GLOW_RADIUS} />
        </Svg>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[styles.flash, place, starStyle]}
        testID="badge-rim-flash"
      >
        <Svg height={box} viewBox={viewBox} width={box}>
          <Path d={STAR} fill="#FFFFFF" />
          <Path d={SMALL_STAR} fill="#FFFFFF" rotation={45} />
        </Svg>
      </Animated.View>
    </>
  );
}

function currentFlash(
  sinceLanding: SharedValue<number>,
  sinceSweep: SharedValue<number>,
): RimFlash {
  'worklet';

  const landing = rimLandingFlash(sinceLanding.value);
  return landing.glowOpacity > 0 ? landing : rimIdleFlash(sinceSweep.value);
}

/** A thin four-point star around 0, 0 with curved sides, like light in a lens. */
function starPath(reach: number, waist: number, width: number): string {
  const w = Number((reach * waist).toFixed(2));
  const side = Number((reach * width).toFixed(2));
  return `M0 ${-reach}Q${w} ${-w} ${side} 0Q${w} ${w} 0 ${reach}Q${-w} ${w} ${-side} 0Q${-w} ${-w} 0 ${-reach}Z`;
}

const styles = StyleSheet.create({
  flash: { position: 'absolute' },
});
