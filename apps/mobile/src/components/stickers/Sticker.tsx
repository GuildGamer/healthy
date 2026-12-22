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
  STICKER_DIE_CUT_STROKE,
  STICKER_HIDDEN_DASH,
  STICKER_HIDDEN_MARK_SIZE,
  STICKER_HIDDEN_MARK_Y,
  STICKER_HIDDEN_SLOT,
  STICKER_HIDDEN_STROKE,
  STICKER_LOCKED_ART_OPACITY,
  STICKER_LOCKED_SHADOW_OPACITY,
  STICKER_RIM_SCALE,
  STICKER_RIM_STROKE,
  STICKER_SHADOW_BLUR,
  STICKER_SHADOW_DX,
  STICKER_SHADOW_DY,
  STICKER_SHADOW_OPACITY,
  STICKER_STITCH_COLOR,
  STICKER_STITCH_DASH,
  STICKER_STITCH_SCALE,
  STICKER_STITCH_STROKE,
} from './constants';
import { STICKER_ART } from './sticker-art';
import { rimForLevel, stickerInsetTransform } from './sticker-rim';
import {
  STICKER_ART_FRAME,
  STICKER_LOCKED_FILL,
  STICKER_RIMS,
  STICKER_SHAPES,
} from './sticker-shapes';
import { stickerFill } from './sticker-tone';
import { StickerShine } from './StickerShine';
import type { MatchMetric, StickerLevel, StickerRim, StickerState, StickerVisual } from './types';

interface StickerProps {
  sticker: StickerVisual;
  level?: StickerLevel;
  state: StickerState;
  size: number;
  /** White band sweeping the face. Off under Reduce Motion. */
  shine?: boolean;
  /** Required when `sticker.tone` is `contest`: the contest's activity. */
  contestMetric?: MatchMetric;
  accessibilityLabel?: string;
  testID?: string;
}

/** A die-cut sticker: earned in colour, locked in grey, hidden as a dashed "?". */
export function Sticker({
  sticker,
  level = 0,
  state,
  size,
  shine = false,
  contestMetric,
  accessibilityLabel,
  testID,
}: StickerProps) {
  if (state === 'hidden') {
    return (
      <HiddenSticker
        accessibilityLabel={accessibilityLabel}
        shape={sticker.shape}
        size={size}
        testID={testID}
      />
    );
  }

  return (
    <PaintedSticker
      accessibilityLabel={accessibilityLabel}
      contestMetric={contestMetric}
      level={level}
      shine={shine && state === 'earned'}
      size={size}
      state={state}
      sticker={sticker}
      testID={testID}
    />
  );
}

function HiddenSticker({
  shape,
  size,
  accessibilityLabel,
  testID,
}: {
  shape: StickerVisual['shape'];
  size: number;
  accessibilityLabel?: string;
  testID?: string;
}) {
  const theme = useTheme();
  const slot = STICKER_HIDDEN_SLOT[theme.scheme];

  return (
    <View
      accessibilityLabel={accessibilityLabel ?? 'Hidden sticker'}
      accessible
      style={{ width: size, height: size }}
      testID={testID}
    >
      <Svg height={size} viewBox="0 0 100 100" width={size}>
        <Path
          d={STICKER_SHAPES[shape]}
          fill={slot}
          stroke={theme.deckCards.track}
          strokeDasharray={[...STICKER_HIDDEN_DASH]}
          strokeWidth={STICKER_HIDDEN_STROKE}
        />
        <SvgText
          fill={theme.deckCards.subtext}
          fontSize={STICKER_HIDDEN_MARK_SIZE}
          fontWeight="700"
          textAnchor="middle"
          x={50}
          y={STICKER_HIDDEN_MARK_Y}
        >
          ?
        </SvgText>
      </Svg>
    </View>
  );
}

function PaintedSticker({
  sticker,
  contestMetric,
  level,
  state,
  size,
  shine,
  accessibilityLabel,
  testID,
}: {
  sticker: StickerVisual;
  contestMetric?: MatchMetric;
  level: StickerLevel;
  state: Exclude<StickerState, 'hidden'>;
  size: number;
  shine: boolean;
  accessibilityLabel?: string;
  testID?: string;
}) {
  const svgId = useId().replace(/:/g, '');
  const isLocked = state === 'locked';
  const rim = isLocked ? null : rimForLevel(level);
  const fill = isLocked ? STICKER_LOCKED_FILL : stickerFill(sticker.tone, contestMetric);
  const path = STICKER_SHAPES[sticker.shape];

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessible={accessibilityLabel != null}
      style={[styles.frame, { width: size, height: size }]}
      testID={testID}
    >
      <StickerFace
        fill={fill}
        path={path}
        rim={rim}
        shadowOpacity={shadowOpacity(isLocked)}
        size={size}
        svgId={svgId}
      />
      <StickerArt art={sticker.art} isLocked={isLocked} size={size} />
      {shine ? <StickerShine shape={sticker.shape} size={size} /> : null}
    </View>
  );
}

function shadowOpacity(isLocked: boolean): number {
  return isLocked ? STICKER_LOCKED_SHADOW_OPACITY : STICKER_SHADOW_OPACITY;
}

function StickerFace({
  path,
  fill,
  rim,
  svgId,
  size,
  shadowOpacity: opacity,
}: {
  path: string;
  fill: string;
  rim: StickerRim | null;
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
            dx={STICKER_SHADOW_DX}
            dy={STICKER_SHADOW_DY}
            floodColor="#000000"
            floodOpacity={opacity}
            stdDeviation={STICKER_SHADOW_BLUR}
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
          strokeWidth={STICKER_DIE_CUT_STROKE}
        />
        <Path d={path} fill={fill} />
        {rim ? (
          <Path
            d={path}
            fill="none"
            stroke={`url(#${rimId})`}
            strokeWidth={STICKER_RIM_STROKE}
            transform={stickerInsetTransform(STICKER_RIM_SCALE)}
          />
        ) : null}
        <Path
          d={path}
          fill="none"
          stroke={STICKER_STITCH_COLOR}
          strokeDasharray={[...STICKER_STITCH_DASH]}
          strokeWidth={STICKER_STITCH_STROKE}
          transform={stickerInsetTransform(STICKER_STITCH_SCALE)}
        />
      </G>
    </Svg>
  );
}

function RimGradient({ id, rim }: { id: string; rim: StickerRim }) {
  const [light, mid, highlight] = STICKER_RIMS[rim];

  return (
    <LinearGradient id={id} x1="0" x2="1" y1="0" y2="1">
      <Stop offset="0" stopColor={light} />
      <Stop offset="0.45" stopColor={mid} />
      <Stop offset="0.6" stopColor={highlight} />
      <Stop offset="1" stopColor={mid} />
    </LinearGradient>
  );
}

function StickerArt({
  art,
  isLocked,
  size,
}: {
  art: StickerVisual['art'];
  isLocked: boolean;
  size: number;
}) {
  const frame = (STICKER_ART_FRAME.size / 100) * size;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.art,
        {
          left: (STICKER_ART_FRAME.x / 100) * size,
          top: (STICKER_ART_FRAME.y / 100) * size,
          width: frame,
          height: frame,
          opacity: isLocked ? STICKER_LOCKED_ART_OPACITY : 1,
        },
        isLocked ? styles.lockedArt : null,
      ]}
    >
      <Image
        accessibilityElementsHidden
        contentFit="contain"
        importantForAccessibility="no-hide-descendants"
        source={STICKER_ART[art]}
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
