import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  ClipPath,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import type { ShareCorners } from '@/components/challenges/GymPhotoShareCard';
import { SHARE_POSTER_RADIUS } from '@/components/challenges/SharePosterCard';
import { SharePosterText } from '@/components/challenges/SharePosterText';
import { BeatsetWordmark } from '@/components/icons';
import { fontWeight } from '@product/brand';
import type { BadgeShareContent, BadgeShareSize } from './badge-share-content';
import { fittedStatFontSize } from './badge-share-fit';
import { BadgeSticker } from './BadgeSticker';
import {
  BADGE_SHARE_CARD,
  BADGE_SHARE_CARD_LAYOUT,
  BADGE_SHARE_CARD_PAGE,
  BADGE_SHARE_COPY,
  BADGE_SHARE_INK,
  BADGE_SHARE_PICTURE_WIDTH,
} from './constants/badge-share';
import type { BadgeLevel, BadgeVisual } from './types';

interface BadgeCardShareProps {
  badge: BadgeVisual;
  level: BadgeLevel;
  content: BadgeShareContent;
  size: BadgeShareSize;
  width: number;
  height: number;
  corners: ShareCorners;
}

/** Collectible card shared later from the badge page. */
export function BadgeCardShare({
  badge,
  level,
  content,
  size,
  width,
  height,
  corners,
}: BadgeCardShareProps) {
  const layout = BADGE_SHARE_CARD_LAYOUT[size];
  const scale = width / BADGE_SHARE_PICTURE_WIDTH;
  const radius = corners === 'round' ? SHARE_POSTER_RADIUS : 0;
  const cardWidth = BADGE_SHARE_CARD.width * scale;
  const cardHeight = BADGE_SHARE_CARD.height * scale;

  return (
    <View
      style={[
        styles.shell,
        {
          width,
          height,
          backgroundColor: BADGE_SHARE_CARD_PAGE,
          borderRadius: radius,
        },
      ]}
      testID="badge-share-card"
    >
      <View
        style={{
          position: 'absolute',
          left: layout.cardLeft * scale,
          top: layout.cardTop * scale,
          width: cardWidth,
          height: cardHeight,
          transform: [{ scale: layout.cardScale }, { rotate: BADGE_SHARE_CARD.tilt }],
          transformOrigin: layout.cardScale === 1 ? 'center' : '50% 0%',
        }}
      >
        <CollectibleFace
          badge={badge}
          cardHeight={cardHeight}
          cardWidth={cardWidth}
          content={content}
          level={level}
          scale={scale}
        />
      </View>
      <SharePosterText
        style={[
          styles.beat,
          {
            top: layout.beatTop * scale,
            width,
            color: BADGE_SHARE_INK,
            fontSize: layout.beatSize * scale,
            lineHeight: layout.beatLine * scale,
          },
        ]}
      >
        {BADGE_SHARE_COPY.beatThat}
      </SharePosterText>
      <View style={[styles.wordmark, { top: layout.wordmarkTop * scale, width }]}>
        <BeatsetWordmark color={BADGE_SHARE_INK} height={layout.wordmarkHeight * scale} />
      </View>
    </View>
  );
}

function CollectibleFace({
  badge,
  level,
  content,
  scale,
  cardWidth,
  cardHeight,
}: {
  badge: BadgeVisual;
  level: BadgeLevel;
  content: BadgeShareContent;
  scale: number;
  cardWidth: number;
  cardHeight: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const frame = BADGE_SHARE_CARD.frame * scale;
  const panelWidth = BADGE_SHARE_CARD.panelWidth * scale;
  const panelHeight = BADGE_SHARE_CARD.panelHeight * scale;
  const gradient = frameGradientPoints();
  const statsWidth =
    (cardWidth - BADGE_SHARE_CARD.lineLeft * scale * 2) / Math.max(content.stats.length, 1);

  return (
    <View style={{ width: cardWidth, height: cardHeight }}>
      <Svg height={cardHeight} width={cardWidth}>
        <Defs>
          <LinearGradient
            id={`frame${uid}`}
            x1={gradient.x1}
            x2={gradient.x2}
            y1={gradient.y1}
            y2={gradient.y2}
          >
            <Stop offset="0" stopColor={content.frameStops[0]} />
            <Stop offset="0.38" stopColor={content.frameStops[1]} />
            <Stop offset="0.62" stopColor={content.frameStops[2]} />
            <Stop offset="1" stopColor={content.frameStops[3]} />
          </LinearGradient>
          <ClipPath id={`panel${uid}`}>
            <Rect
              height={panelHeight}
              rx={BADGE_SHARE_CARD.panelRadius * scale}
              ry={BADGE_SHARE_CARD.panelRadius * scale}
              width={panelWidth}
              x={frame}
              y={frame}
            />
          </ClipPath>
        </Defs>
        <Rect
          fill={`url(#frame${uid})`}
          height={cardHeight}
          rx={BADGE_SHARE_CARD.radius * scale}
          ry={BADGE_SHARE_CARD.radius * scale}
          width={cardWidth}
        />
        <Rect
          fill={content.card.panel}
          height={panelHeight}
          rx={BADGE_SHARE_CARD.panelRadius * scale}
          ry={BADGE_SHARE_CARD.panelRadius * scale}
          width={panelWidth}
          x={frame}
          y={frame}
        />
        <Path
          clipPath={`url(#panel${uid})`}
          d={scalePath('M-40 420L300 -40H380L-40 540Z', scale)}
          fill={content.card.bands}
        />
        <Path
          clipPath={`url(#panel${uid})`}
          d={scalePath('M60 640L470 80V180L130 640Z', scale)}
          fill={content.card.bands}
        />
      </Svg>
      <View
        style={{
          position: 'absolute',
          left: BADGE_SHARE_CARD.nameLeft * scale,
          top: BADGE_SHARE_CARD.nameTop * scale,
          right: BADGE_SHARE_CARD.chipRight * scale + 96 * scale,
        }}
      >
        <SharePosterText
          adjustsFontSizeToFit
          numberOfLines={1}
          style={{
            width: '100%',
            color: BADGE_SHARE_INK,
            fontSize: BADGE_SHARE_CARD.nameSize * scale,
            fontWeight: fontWeight.bold,
            lineHeight: BADGE_SHARE_CARD.nameLine * scale,
          }}
        >
          {content.name}
        </SharePosterText>
      </View>
      <View
        style={[
          styles.chip,
          {
            top: BADGE_SHARE_CARD.chipTop * scale,
            right: BADGE_SHARE_CARD.chipRight * scale,
            height: BADGE_SHARE_CARD.chipHeight * scale,
            paddingHorizontal: BADGE_SHARE_CARD.chipPad * scale,
            borderRadius: (BADGE_SHARE_CARD.chipHeight * scale) / 2,
            backgroundColor: content.chipFill,
          },
        ]}
      >
        <SharePosterText
          style={{
            color: '#0B1220',
            fontSize: BADGE_SHARE_CARD.chipSize * scale,
            fontWeight: fontWeight.bold,
          }}
        >
          {content.chip}
        </SharePosterText>
      </View>
      <View
        style={{
          position: 'absolute',
          left: BADGE_SHARE_CARD.badgeLeft * scale,
          top: BADGE_SHARE_CARD.badgeTop * scale,
        }}
      >
        <BadgeSticker badge={badge} level={level} size={BADGE_SHARE_CARD.badgeWidth * scale} />
      </View>
      <View
        style={{
          position: 'absolute',
          left: BADGE_SHARE_CARD.lineLeft * scale,
          right: BADGE_SHARE_CARD.lineLeft * scale,
          top: BADGE_SHARE_CARD.lineTop * scale,
        }}
      >
        <SharePosterText
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          numberOfLines={1}
          style={{
            width: '100%',
            color: BADGE_SHARE_INK,
            fontSize: BADGE_SHARE_CARD.lineSize * scale,
            fontWeight: fontWeight.semibold,
            lineHeight: BADGE_SHARE_CARD.lineHeight * scale,
          }}
        >
          {content.line}
        </SharePosterText>
      </View>
      <View
        style={{
          position: 'absolute',
          left: BADGE_SHARE_CARD.lineLeft * scale,
          right: BADGE_SHARE_CARD.lineLeft * scale,
          top: BADGE_SHARE_CARD.ruleTop * scale,
          height: BADGE_SHARE_CARD.ruleHeight * scale,
          backgroundColor: 'rgba(255,255,255,0.22)',
        }}
      />
      <View
        style={[
          styles.stats,
          {
            left: BADGE_SHARE_CARD.lineLeft * scale,
            right: BADGE_SHARE_CARD.lineLeft * scale,
            top:
              (BADGE_SHARE_CARD.ruleTop + BADGE_SHARE_CARD.ruleHeight + BADGE_SHARE_CARD.statsGap) *
              scale,
          },
        ]}
      >
        {content.stats.map((stat, index) => {
          const align = statAlign(index, content.stats.length);
          return (
            <View key={stat.label} style={[styles.stat, { width: statsWidth }]}>
              <SharePosterText
                style={{
                  color: 'rgba(255,255,255,0.84)',
                  fontSize: BADGE_SHARE_CARD.statLabelSize * scale,
                  fontWeight: fontWeight.medium,
                  lineHeight: BADGE_SHARE_CARD.statLabelLine * scale,
                  textAlign: align,
                  width: '100%',
                }}
              >
                {stat.label}
              </SharePosterText>
              <CardStatValue
                align={align}
                fontSize={BADGE_SHARE_CARD.statValueSize * scale}
                lineHeight={BADGE_SHARE_CARD.statValueLine * scale}
                value={stat.value}
                width={statsWidth}
              />
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Shrink a stat only when it would cross into the next column. */
function CardStatValue({
  value,
  align,
  fontSize,
  lineHeight,
  width,
}: {
  value: string;
  align: 'left' | 'center' | 'right';
  fontSize: number;
  lineHeight: number;
  width: number;
}) {
  const fittedSize = fittedStatFontSize(value, width, fontSize);
  const fittedLine = fontSize > 0 ? lineHeight * (fittedSize / fontSize) : lineHeight;

  return (
    <SharePosterText
      numberOfLines={1}
      style={{
        color: BADGE_SHARE_INK,
        fontSize: fittedSize,
        fontWeight: fontWeight.bold,
        lineHeight: fittedLine,
        textAlign: align,
        width,
      }}
    >
      {value}
    </SharePosterText>
  );
}

function statAlign(index: number, count: number): 'left' | 'center' | 'right' {
  if (count <= 1 || index === 0) {
    return 'left';
  }
  if (index === count - 1) {
    return 'right';
  }
  return 'center';
}

function frameGradientPoints(): { x1: number; y1: number; x2: number; y2: number } {
  const radians = (150 * Math.PI) / 180;
  const x = Math.sin(radians);
  const y = -Math.cos(radians);
  return {
    x1: 0.5 - x / 2,
    y1: 0.5 - y / 2,
    x2: 0.5 + x / 2,
    y2: 0.5 + y / 2,
  };
}

function scalePath(path: string, scale: number): string {
  return path.replace(/-?\d+(\.\d+)?/g, (value) => String(Number(value) * scale));
}

const styles = StyleSheet.create({
  shell: {
    overflow: 'hidden',
  },
  beat: {
    position: 'absolute',
    textAlign: 'center',
    fontWeight: fontWeight.semibold,
  },
  wordmark: {
    position: 'absolute',
    alignItems: 'center',
  },
  chip: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stat: {
    flexGrow: 0,
    flexShrink: 0,
  },
});
