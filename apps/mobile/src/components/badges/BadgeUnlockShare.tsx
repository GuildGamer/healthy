import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { ShareCorners } from '@/components/challenges/GymPhotoShareCard';
import { SHARE_POSTER_RADIUS } from '@/components/challenges/share-poster-size';
import { SharePosterText } from '@/components/challenges/SharePosterText';
import { BeatsetWordmark } from '@/components/icons';
import { displayFontFamily } from '@/lib/fonts';
import type { BadgeShareContent, BadgeShareSize } from './badge-share-content';
import { BADGE_STICKER_ASPECT } from './badge-svg';
import { BadgeSticker } from './BadgeSticker';
import {
  BADGE_SHARE_PICTURE_WIDTH,
  BADGE_SHARE_RAY_COUNT,
  BADGE_SHARE_RAY_START,
  BADGE_SHARE_RAY_SWEEP,
  BADGE_SHARE_UNLOCK_LAYOUT,
} from './constants/badge-share';
import type { BadgeLevel, BadgeVisual } from './types';

interface BadgeUnlockShareProps {
  badge: BadgeVisual;
  level: BadgeLevel;
  content: BadgeShareContent;
  size: BadgeShareSize;
  width: number;
  height: number;
  corners: ShareCorners;
}

/** Unlock share image: big sticker, rays, sparkles, name, line, wordmark. */
export function BadgeUnlockShare({
  badge,
  level,
  content,
  size,
  width,
  height,
  corners,
}: BadgeUnlockShareProps) {
  const layout = BADGE_SHARE_UNLOCK_LAYOUT[size];
  const scale = width / BADGE_SHARE_PICTURE_WIDTH;
  const radius = corners === 'round' ? SHARE_POSTER_RADIUS : 0;
  const twoLines = content.nameLines.length > 1;
  const nameSize = (twoLines ? layout.nameSizeTwo : layout.nameSizeOne) * scale;
  const nameLine = (twoLines ? layout.nameLineTwo : layout.nameLineOne) * scale;
  const nameTop = (twoLines ? layout.nameTopTwo : layout.nameTopOne) * scale;
  const badgeWidth = layout.badgeWidth * scale;
  const badgeHeight = badgeWidth / BADGE_STICKER_ASPECT;
  const lineTop = nameTop + nameLine * content.nameLines.length + layout.lineGap * scale;
  const wordmarkTop = lineTop + layout.lineHeight * scale + layout.wordmarkGap * scale;

  return (
    <View
      style={[
        styles.shell,
        {
          width,
          height,
          backgroundColor: content.unlock.background,
          borderRadius: radius,
        },
      ]}
      testID="badge-share-card"
    >
      <UnlockRays
        colour={content.unlock.rays}
        cx={layout.raysX * scale}
        cy={layout.raysY * scale}
        height={height}
        width={width}
      />
      {layout.sparkles.map((sparkle) => (
        <Sparkle
          key={`${sparkle.x}-${sparkle.y}`}
          radius={sparkle.r * scale}
          x={sparkle.x * scale}
          y={sparkle.y * scale}
        />
      ))}
      <View
        style={{
          position: 'absolute',
          left: layout.raysX * scale - badgeWidth / 2,
          top: layout.raysY * scale - badgeHeight / 2,
        }}
      >
        <BadgeSticker badge={badge} level={level} size={badgeWidth} tilt={layout.badgeTilt} />
      </View>
      <View style={[styles.nameBlock, { top: nameTop, width }]}>
        {content.nameLines.map((line) => (
          <SharePosterText
            adjustsFontSizeToFit
            key={line}
            numberOfLines={1}
            style={[
              styles.name,
              {
                color: content.ink,
                fontSize: nameSize,
                lineHeight: nameLine,
                width: layout.nameMaxWidth * scale,
              },
            ]}
          >
            {line}
          </SharePosterText>
        ))}
      </View>
      <SharePosterText
        adjustsFontSizeToFit
        numberOfLines={1}
        style={[
          styles.line,
          {
            top: lineTop,
            color: content.ink,
            fontSize: layout.lineSize * scale,
            lineHeight: layout.lineHeight * scale,
            width: layout.nameMaxWidth * scale,
            left: (width - layout.nameMaxWidth * scale) / 2,
          },
        ]}
      >
        {content.line}
      </SharePosterText>
      <View style={[styles.wordmark, { top: wordmarkTop, width }]}>
        <BeatsetWordmark color={content.ink} height={layout.wordmarkHeight * scale} />
      </View>
    </View>
  );
}

function UnlockRays({
  colour,
  cx,
  cy,
  width,
  height,
}: {
  colour: string;
  cx: number;
  cy: number;
  width: number;
  height: number;
}) {
  const reach = Math.hypot(width, height);
  const rays = Array.from({ length: BADGE_SHARE_RAY_COUNT }, (_, index) => {
    const start = BADGE_SHARE_RAY_START + index * (BADGE_SHARE_RAY_SWEEP * 2);
    return rayPath(cx, cy, start, BADGE_SHARE_RAY_SWEEP, reach);
  });

  return (
    <Svg height={height} style={StyleSheet.absoluteFill} width={width}>
      {rays.map((d) => (
        <Path d={d} fill={colour} key={d} />
      ))}
    </Svg>
  );
}

function rayPath(
  cx: number,
  cy: number,
  startDeg: number,
  sweepDeg: number,
  reach: number,
): string {
  const a0 = ((startDeg - 90) * Math.PI) / 180;
  const a1 = ((startDeg + sweepDeg - 90) * Math.PI) / 180;
  return `M${cx} ${cy}L${cx + reach * Math.cos(a0)} ${cy + reach * Math.sin(a0)}L${cx + reach * Math.cos(a1)} ${cy + reach * Math.sin(a1)}Z`;
}

function Sparkle({ x, y, radius }: { x: number; y: number; radius: number }) {
  const inner = radius * 0.28;
  const cx = radius;
  const cy = radius;
  const d = [
    `M${cx} ${cy - radius}`,
    `L${cx + inner} ${cy - inner}`,
    `L${cx + radius} ${cy}`,
    `L${cx + inner} ${cy + inner}`,
    `L${cx} ${cy + radius}`,
    `L${cx - inner} ${cy + inner}`,
    `L${cx - radius} ${cy}`,
    `L${cx - inner} ${cy - inner}`,
    'Z',
  ].join('');

  return (
    <Svg
      height={radius * 2}
      style={{ position: 'absolute', left: x - radius, top: y - radius }}
      width={radius * 2}
    >
      <Path d={d} fill="#FFFFFF" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  shell: {
    overflow: 'hidden',
  },
  nameBlock: {
    position: 'absolute',
    alignItems: 'center',
  },
  name: {
    fontFamily: displayFontFamily,
    textAlign: 'center',
  },
  line: {
    position: 'absolute',
    fontWeight: '600',
    textAlign: 'center',
  },
  wordmark: {
    position: 'absolute',
    alignItems: 'center',
  },
});
