import { Image } from 'expo-image';
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  FeDropShadow,
  Filter,
  G,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { useTheme } from '@/theme';
import {
  BADGE_DIE_CUT_STROKE,
  BADGE_HIDDEN_DASH,
  BADGE_HIDDEN_MARK_SIZE,
  BADGE_HIDDEN_MARK_Y,
  BADGE_HIDDEN_SLOT,
  BADGE_HIDDEN_STROKE,
  BADGE_LOCKED_ART_OPACITY,
  BADGE_LOCKED_SHADOW_OPACITY,
  BADGE_RIM_SCALE,
  BADGE_RIM_STROKE,
  BADGE_SHADOW_BLUR,
  BADGE_SHADOW_DX,
  BADGE_SHADOW_DY,
  BADGE_SHADOW_OPACITY,
  BADGE_STITCH_COLOR,
  BADGE_STITCH_DASH,
  BADGE_STITCH_SCALE,
  BADGE_STITCH_STROKE,
} from './constants';
import { BADGE_ART } from './badge-art';
import { rimForLevel, badgeInsetTransform } from './badge-rim';
import {
  BADGE_ART_FRAME,
  BADGE_LOCKED_FILL,
  BADGE_RIMS,
  BADGE_SHAPES,
} from './badge-shapes';
import { badgeFill } from './badge-tone';
import { BadgeShine } from './BadgeShine';
import type { MatchMetric, BadgeLevel, BadgeRim, BadgeState, BadgeVisual } from './types';

interface BadgeProps {
  badge: BadgeVisual;
  level?: BadgeLevel;
  state: BadgeState;
  size: number;
  /** White band sweeping the face. Off under Reduce Motion. */
  shine?: boolean;
  /** The contest's activity, when this badge is a contest honor. */
  contestMetric?: MatchMetric;
  accessibilityLabel?: string;
  testID?: string;
}

/** A die-cut badge: earned in colour, locked in grey, hidden as a dashed "?". */
export function Badge({
  badge,
  level = 0,
  state,
  size,
  shine = false,
  contestMetric,
  accessibilityLabel,
  testID,
}: BadgeProps) {
  if (state === 'hidden') {
    return (
      <HiddenBadge
        accessibilityLabel={accessibilityLabel}
        shape={badge.shape}
        size={size}
        testID={testID}
      />
    );
  }

  return (
    <PaintedBadge
      accessibilityLabel={accessibilityLabel}
      contestMetric={contestMetric}
      level={level}
      shine={shine && state === 'earned'}
      size={size}
      state={state}
      badge={badge}
      testID={testID}
    />
  );
}

function HiddenBadge({
  shape,
  size,
  accessibilityLabel,
  testID,
}: {
  shape: BadgeVisual['shape'];
  size: number;
  accessibilityLabel?: string;
  testID?: string;
}) {
  const theme = useTheme();
  const slot = BADGE_HIDDEN_SLOT[theme.scheme];

  return (
    <View
      accessibilityLabel={accessibilityLabel ?? 'Hidden badge'}
      accessible
      style={{ width: size, height: size }}
      testID={testID}
    >
      <Svg height={size} viewBox="0 0 100 100" width={size}>
        <Path
          d={BADGE_SHAPES[shape]}
          fill={slot}
          stroke={theme.deckCards.track}
          strokeDasharray={[...BADGE_HIDDEN_DASH]}
          strokeWidth={BADGE_HIDDEN_STROKE}
        />
        <SvgText
          fill={theme.deckCards.subtext}
          fontSize={BADGE_HIDDEN_MARK_SIZE}
          fontWeight="700"
          textAnchor="middle"
          x={50}
          y={BADGE_HIDDEN_MARK_Y}
        >
          ?
        </SvgText>
      </Svg>
    </View>
  );
}

function PaintedBadge({
  badge,
  contestMetric,
  level,
  state,
  size,
  shine,
  accessibilityLabel,
  testID,
}: {
  badge: BadgeVisual;
  contestMetric?: MatchMetric;
  level: BadgeLevel;
  state: Exclude<BadgeState, 'hidden'>;
  size: number;
  shine: boolean;
  accessibilityLabel?: string;
  testID?: string;
}) {
  const svgId = useId().replace(/:/g, '');
  const isLocked = state === 'locked';
  const rim = isLocked ? null : rimForLevel(level);
  const fill = isLocked ? BADGE_LOCKED_FILL : badgeFill(badge.tone, contestMetric);
  const path = BADGE_SHAPES[badge.shape];

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessible={accessibilityLabel != null}
      style={[styles.frame, { width: size, height: size }]}
      testID={testID}
    >
      <BadgeFace
        fill={fill}
        path={path}
        rim={rim}
        shadowOpacity={shadowOpacity(isLocked)}
        size={size}
        svgId={svgId}
      />
      <BadgeArt art={badge.art} isLocked={isLocked} size={size} />
      {shine ? <BadgeShine shape={badge.shape} size={size} /> : null}
    </View>
  );
}

function shadowOpacity(isLocked: boolean): number {
  return isLocked ? BADGE_LOCKED_SHADOW_OPACITY : BADGE_SHADOW_OPACITY;
}

function BadgeFace({
  path,
  fill,
  rim,
  svgId,
  size,
  shadowOpacity: opacity,
}: {
  path: string;
  fill: string;
  rim: BadgeRim | null;
  svgId: string;
  size: number;
  shadowOpacity: number;
}) {
  const shadowId = `shadow-${svgId}`;
  const rimId = `rim-${svgId}`;

  return (
    <Svg height={size} style={styles.svg} viewBox="0 0 100 100" width={size}>
      <Defs>
        <Filter height="170%" id={shadowId} width="160%" x="-30%" y="-30%">
          <FeDropShadow
            dx={BADGE_SHADOW_DX}
            dy={BADGE_SHADOW_DY}
            floodColor="#000000"
            floodOpacity={opacity}
            stdDeviation={BADGE_SHADOW_BLUR}
          />
        </Filter>
        {rim ? <RimGradient id={rimId} rim={rim} /> : null}
      </Defs>
      <G filter={`url(#${shadowId})`}>
        <Path
          d={path}
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeLinejoin="round"
          strokeWidth={BADGE_DIE_CUT_STROKE}
        />
        <Path d={path} fill={fill} />
        {rim ? (
          <Path
            d={path}
            fill="none"
            stroke={`url(#${rimId})`}
            strokeWidth={BADGE_RIM_STROKE}
            transform={badgeInsetTransform(BADGE_RIM_SCALE)}
          />
        ) : null}
        <Path
          d={path}
          fill="none"
          stroke={BADGE_STITCH_COLOR}
          strokeDasharray={[...BADGE_STITCH_DASH]}
          strokeWidth={BADGE_STITCH_STROKE}
          transform={badgeInsetTransform(BADGE_STITCH_SCALE)}
        />
      </G>
    </Svg>
  );
}

function RimGradient({ id, rim }: { id: string; rim: BadgeRim }) {
  const [light, mid, highlight] = BADGE_RIMS[rim];

  return (
    <LinearGradient id={id} x1="0" x2="1" y1="0" y2="1">
      <Stop offset="0" stopColor={light} />
      <Stop offset="0.45" stopColor={mid} />
      <Stop offset="0.6" stopColor={highlight} />
      <Stop offset="1" stopColor={mid} />
    </LinearGradient>
  );
}

function BadgeArt({
  art,
  isLocked,
  size,
}: {
  art: BadgeVisual['art'];
  isLocked: boolean;
  size: number;
}) {
  const frame = (BADGE_ART_FRAME.size / 100) * size;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.art,
        {
          left: (BADGE_ART_FRAME.x / 100) * size,
          top: (BADGE_ART_FRAME.y / 100) * size,
          width: frame,
          height: frame,
          opacity: isLocked ? BADGE_LOCKED_ART_OPACITY : 1,
        },
        isLocked ? styles.lockedArt : null,
      ]}
    >
      <Image
        accessibilityElementsHidden
        contentFit="contain"
        importantForAccessibility="no-hide-descendants"
        source={BADGE_ART[art]}
        style={styles.artImage}
        transition={0}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'visible',
  },
  svg: {
    overflow: 'visible',
  },
  art: {
    position: 'absolute',
  },
  lockedArt: {
    filter: [{ grayscale: 1 }],
  },
  artImage: {
    width: '100%',
    height: '100%',
  },
});
