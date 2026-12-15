import { lightColors } from '@product/brand';
import type { ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { BEATSET_MARK_PATH, BEATSET_WHOLE_B_PATH } from '@/components/icons';
import {
  SPLASH_ICON_RADIUS,
  SPLASH_ICON_SIZE,
  SPLASH_MARK_OFFSET,
  SPLASH_MARK_SCALE,
  SPLASH_SWEEP,
} from './constants/splash-intro';
import type { SplashPose, SweepEdge } from './splash-intro-motion';

/** The app icon is drawn in Clinic accent in both modes, matching splash-icon.png. */
const ICON_FILL = lightColors.accent;
const MARK_FILL = '#FFFFFF';
const MARK_TRANSFORM = `translate(${SPLASH_MARK_OFFSET.x} ${SPLASH_MARK_OFFSET.y}) scale(${SPLASH_MARK_SCALE})`;

/** Where the sweep starts, in tile points; each clip turns about it. */
const SWEEP_PIVOT = {
  x: SPLASH_MARK_OFFSET.x + SPLASH_MARK_SCALE * SPLASH_SWEEP.origin.x,
  y: SPLASH_MARK_OFFSET.y + SPLASH_MARK_SCALE * SPLASH_SWEEP.origin.y,
};
const UNTURN = `${-SPLASH_SWEEP.angleDeg}deg`;
/** Each clip reaches this far from the pivot, past every corner of the tile. */
const CLIP_REACH = 160;

type SweepSide = 'behind' | 'ahead';

interface SplashStrikeTileProps {
  pose: SplashPose;
}

/** The icon tile: a whole b until the bolt sweeps through it and leaves the finished mark. */
export function SplashStrikeTile({ pose }: SplashStrikeTileProps) {
  return (
    <Animated.View
      accessibilityLabel="Beatset"
      accessible
      style={[
        styles.tile,
        {
          opacity: pose.tileOpacity,
          transform: [{ scaleX: pose.tileScaleX }, { scaleY: pose.tileScaleY }],
        },
      ]}
      testID="splash-icon"
    >
      <View style={styles.fill} />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: pose.markOpacity }]}>
        <SweepClip side="behind" sweep={pose.sweepBehind}>
          <MarkShape path={BEATSET_MARK_PATH} />
        </SweepClip>
        <SweepClip side="ahead" sweep={pose.sweepAhead}>
          <MarkShape fillRule="evenodd" path={BEATSET_WHOLE_B_PATH} />
        </SweepClip>
      </Animated.View>
    </Animated.View>
  );
}

function MarkShape({ path, fillRule = 'nonzero' }: { path: string; fillRule?: 'nonzero' | 'evenodd' }) {
  return (
    <Svg height={SPLASH_ICON_SIZE} width={SPLASH_ICON_SIZE}>
      <Path d={path} fill={MARK_FILL} fillRule={fillRule} transform={MARK_TRANSFORM} />
    </Svg>
  );
}

/**
 * Shows its children only on one side of the bolt's front. The clip is turned
 * to the bolt's heading and slides along it; its content slides back by the
 * same amount and turns back, so the drawing itself never moves.
 */
function SweepClip({
  side,
  sweep,
  children,
}: {
  side: SweepSide;
  sweep: SweepEdge;
  children: ReactNode;
}) {
  const reach = side === 'behind' ? -CLIP_REACH : 0;

  return (
    <View style={styles.pivot}>
      <Animated.View style={[styles.clip, { left: reach, transform: [{ translateX: sweep.edge }] }]}>
        <Animated.View
          style={[
            styles.unturn,
            {
              left: -reach,
              transform: [{ translateX: sweep.counterEdge }, { rotate: UNTURN }],
            },
          ]}
        >
          <View style={styles.drawing}>{children}</View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: SPLASH_ICON_SIZE,
    height: SPLASH_ICON_SIZE,
  },
  fill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: SPLASH_ICON_RADIUS,
    backgroundColor: ICON_FILL,
  },
  /** A point at the sweep origin, turned to the bolt's heading. */
  pivot: {
    position: 'absolute',
    left: SWEEP_PIVOT.x,
    top: SWEEP_PIVOT.y,
    width: 0,
    height: 0,
    transform: [{ rotate: `${SPLASH_SWEEP.angleDeg}deg` }],
  },
  clip: {
    position: 'absolute',
    top: -CLIP_REACH,
    width: CLIP_REACH,
    height: CLIP_REACH * 2,
    overflow: 'hidden',
  },
  /** Back at the pivot, level again. */
  unturn: {
    position: 'absolute',
    top: CLIP_REACH,
    width: 0,
    height: 0,
  },
  drawing: {
    position: 'absolute',
    left: -SWEEP_PIVOT.x,
    top: -SWEEP_PIVOT.y,
    width: SPLASH_ICON_SIZE,
    height: SPLASH_ICON_SIZE,
  },
});
