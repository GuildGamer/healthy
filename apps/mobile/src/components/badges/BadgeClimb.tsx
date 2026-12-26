import { useId, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';
import { rimAngle } from './badge-rim';
import { BADGE_ASPECT, badgeFaceSvg, badgeNumberSvg, badgeRimSvg } from './badge-svg';
import { BadgeNextRim } from './BadgeNextRim';
import { BadgeRimFlash } from './BadgeRimFlash';
import { rimBump } from './rim-light';
import type { BadgeLevel, BadgeState, BadgeVisual } from './types';
import { useRimLight } from './useRimLight';

interface BadgeClimbProps {
  badge: BadgeVisual;
  level: BadgeLevel;
  state: BadgeState;
  number: string;
  /** How close the next level is, 0 to 1. 0 draws the plain badge. */
  ratio: number;
  size: number;
  /** Fades the new metal and its light as the badge leaves the middle. */
  metalOpacity: SharedValue<number>;
  reduceMotion: boolean;
}

/**
 * A badge on its way to the next level: the next metal runs round the rim,
 * catches the light where it stops, then shines quietly every few seconds.
 */
export function BadgeClimb({
  badge,
  level,
  state,
  number,
  ratio,
  size,
  metalOpacity,
  reduceMotion,
}: BadgeClimbProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const height = size / BADGE_ASPECT;
  const target = rimAngle(ratio);
  const light = useRimLight(target, reduceMotion);
  const { sinceLanding } = light;
  const layers = useMemo(() => {
    const drawing = { id: badge.id, group: badge.group, state, level, number };
    return {
      rim: badgeRimSvg({ ...drawing, uid: `${uid}r` }),
      face: badgeFaceSvg({ ...drawing, uid: `${uid}f` }),
      number: badgeNumberSvg({ ...drawing, uid: `${uid}n` }),
    };
  }, [badge.group, badge.id, level, number, state, uid]);
  const hasMetal = target > 0;
  const bumpStyle = useAnimatedStyle(() => ({
    transform: [{ scale: hasMetal ? rimBump(sinceLanding.value) : 1 }],
  }));

  const metalStyle = useAnimatedStyle(() => ({ opacity: metalOpacity.value }));

  return (
    <Animated.View style={[{ width: size, height }, bumpStyle]} testID="badge-climb">
      <SvgXml height={height} width={size} xml={layers.rim} />
      {hasMetal ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.layer, { width: size, height }, metalStyle]}
        >
          <BadgeNextRim level={level} light={light} size={size} target={target} />
        </Animated.View>
      ) : null}
      <SvgXml height={height} style={styles.layer} width={size} xml={layers.face} />
      {hasMetal && !reduceMotion ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.layer, { width: size, height }, metalStyle]}
        >
          <BadgeRimFlash level={level} light={light} size={size} target={target} />
        </Animated.View>
      ) : null}
      <SvgXml height={height} style={styles.layer} width={size} xml={layers.number} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, top: 0 },
});
