import { fontSize, fontWeight, spacing } from '@product/brand';
import { type ReactNode, useState } from 'react';
import { type LayoutRectangle, StyleSheet, type TextStyle, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { RollingNumber } from '@/components/celebration';
import {
  PosterGoat,
  posterHasGoatRoom,
  type PosterGoatPose,
  useNumeralAnchor,
} from '@/components/share/PosterGoat';
import { ShareBrandLockup } from '@/components/share/ShareBrandLockup';
import { WordSticker } from '@/components/share/WordSticker';
import { fitRouteToViewBox, type ShareRoutePoint } from '@/lib/share-route-path';
import { useTheme } from '@/theme';
import type { ShareCorners } from './GymPhotoShareCard';
import { weekdayName } from './reading-time';
import { shareFillStyle, type ShareFillId } from './share-fill';
import { posterValueMetrics, posterWhen } from './share-poster';
import { SharePosterText } from './SharePosterText';
import type { SharePoster } from './types/share-poster';

export const SHARE_POSTER_WIDTH = 300;
export const SHARE_POSTER_HEIGHT = 375;
export const SHARE_POSTER_RADIUS = 26;
/** Inset so type survives social crop / Stories chrome (~10%+ of the card). */
export const SHARE_POSTER_PADDING = 34;

/** Padding so the path sits in the middle band and leaves room for type. */
const ROUTE_PADDING = 44;

/**
 * The card the history Share screen shows, and the image a share sheet sends.
 * Pass width/height to fill the in-app pager slot; capture twins keep design size.
 */
export function SharePosterCard({
  poster,
  runLine,
  runDays,
  routePoints,
  fillId,
  corners = 'round',
  width = SHARE_POSTER_WIDTH,
  height = SHARE_POSTER_HEIGHT,
  goat,
  scene,
  stamp = poster.stamp ?? null,
  testID = 'share-poster-image',
}: {
  poster: SharePoster;
  /** @deprecated Prefer `runDays` so the streak can roll. */
  runLine?: string | null;
  /** Consecutive finish days for this challenge; renders under the brand lockup. */
  runDays?: number | null;
  /** Walk GPS path for this finish; history shares omit it. */
  routePoints?: ShareRoutePoint[];
  /** Optional colour override from the share fill carousel. */
  fillId?: ShareFillId;
  /** Preview stays rounded; the capture twin is square. */
  corners?: ShareCorners;
  width?: number;
  height?: number;
  /**
   * The goat on the card. Default: standing on the numeral (flex) when it is a
   * short number with room above it; `null` for none.
   */
  goat?: PosterGoatPose | null;
  /**
   * A scene between the top row and the numeral (the day's fan of cards). It is
   * given the measured space; the numeral drops to its compact size and the
   * scene carries the goat.
   */
  scene?: (size: { width: number; height: number }) => ReactNode;
  /** A word sticker slapped over the numeral's right edge ("New PB"). */
  stamp?: string | null;
  testID?: string;
}) {
  const { deckCards } = useTheme();
  const hasRoute = Boolean(routePoints && routePoints.length >= 2);
  const chosen = fillId ? shareFillStyle(fillId) : null;
  const themeFill = poster.kind === 'streak' ? deckCards.streak : deckCards[poster.kind];
  const fill = chosen?.backgroundColor ?? themeFill;
  const ink = chosen
    ? { text: chosen.text, subtext: chosen.subtext, track: chosen.track }
    : deckCards;
  const layoutScale = width / SHARE_POSTER_WIDTH;
  const baseValue = posterValueMetrics(poster.value, Boolean(scene));
  const valueMetrics = {
    fontSize: baseValue.fontSize * layoutScale,
    letterSpacing: baseValue.letterSpacing * layoutScale,
    lineHeight: baseValue.lineHeight * layoutScale,
  };
  const labelStyle = [
    styles.posterLabel,
    { color: ink.subtext, fontSize: fontSize.sm * layoutScale },
  ];
  const pathStroke = deckCards.tones.walk;
  const corner = poster.corner ?? weekdayName(posterWhen(poster));
  // Corners stay at one fixed radius at any preview size, so every card matches.
  const radius = corners === 'round' ? SHARE_POSTER_RADIUS : 0;
  const pad = SHARE_POSTER_PADDING * layoutScale;
  const brandHeight = Math.round(40 * layoutScale);
  const hasFacts = Boolean(poster.facts && poster.facts.length > 0);
  const goatPose =
    goat === null || scene
      ? null
      : posterHasGoatRoom(poster.value, hasFacts, hasRoute)
        ? (goat ?? 'flex')
        : null;
  const numeral = useNumeralAnchor(poster.value, valueMetrics.fontSize);
  const [sceneSize, setSceneSize] = useState<{ width: number; height: number } | null>(null);
  const [row, setRow] = useState({ x: 0, y: 0 });
  const [labelBox, setLabelBox] = useState<LayoutRectangle | null>(null);
  const [cornerBox, setCornerBox] = useState<LayoutRectangle | null>(null);
  const obstacles = [labelBox, cornerBox]
    .filter((b): b is LayoutRectangle => b !== null)
    .map((b) => ({ x: row.x + b.x, width: b.width, bottom: row.y + b.y + b.height }));

  return (
    <View
      style={[
        styles.shell,
        { width, height },
        corners === 'round' ? { borderRadius: radius } : null,
      ]}
      testID={testID}
    >
      <View style={[styles.fill, { backgroundColor: fill, borderRadius: radius }]}>
        {hasRoute && routePoints ? (
          <PosterRoute height={height} pathStroke={pathStroke} points={routePoints} width={width} />
        ) : null}
      </View>
      <View style={[styles.type, { padding: pad }]}>
        <View
          onLayout={(event) => {
            const { x, y } = event.nativeEvent.layout;
            setRow({ x, y });
          }}
          style={styles.posterTop}
        >
          <SharePosterText
            onLayout={(event) => setLabelBox(event.nativeEvent.layout)}
            style={labelStyle}
          >
            {poster.label}
          </SharePosterText>
          <SharePosterText
            onLayout={(event) => setCornerBox(event.nativeEvent.layout)}
            style={labelStyle}
          >
            {corner}
          </SharePosterText>
        </View>
        {scene ? (
          <View
            onLayout={(event) => {
              const { width: w, height: h } = event.nativeEvent.layout;
              setSceneSize({ width: w, height: h });
            }}
            style={[styles.scene, { marginTop: 10 * layoutScale, marginBottom: 6 * layoutScale }]}
          >
            {sceneSize ? scene(sceneSize) : null}
          </View>
        ) : null}
        <SharePosterText
          onLayout={numeral.onLayout}
          onTextLayout={numeral.onTextLayout}
          style={[styles.posterValue, { color: ink.text }, valueMetrics]}
        >
          {poster.value}
        </SharePosterText>
        <SharePosterText
          style={[
            styles.posterUnit,
            {
              color: ink.subtext,
              fontSize: 17 * layoutScale,
              marginTop: spacing.sm * layoutScale,
            },
          ]}
        >
          {poster.unit}
        </SharePosterText>
        {poster.facts && poster.facts.length > 0 ? (
          <View
            style={[styles.posterFacts, { gap: 12 * layoutScale, marginTop: 16 * layoutScale }]}
          >
            {poster.facts.map((fact) => (
              <View key={fact.label} style={styles.posterFact}>
                <SharePosterText
                  style={[styles.posterFactValue, { color: ink.text, fontSize: 16 * layoutScale }]}
                >
                  {fact.value}
                </SharePosterText>
                <SharePosterText
                  style={[
                    styles.posterFactLabel,
                    { color: ink.subtext, fontSize: 11 * layoutScale },
                  ]}
                >
                  {fact.label}
                </SharePosterText>
              </View>
            ))}
          </View>
        ) : null}
        <View
          style={[
            styles.posterBrand,
            {
              borderTopColor: ink.track,
              marginTop: 20 * layoutScale,
              paddingTop: 14 * layoutScale,
            },
          ]}
        >
          <ShareBrandLockup color={ink.text} height={brandHeight} />
          <PosterRunLine labelStyle={labelStyle} runDays={runDays} runLine={runLine} />
        </View>
        {stamp && numeral.anchor ? (
          <View
            pointerEvents="none"
            style={[
              styles.stamp,
              {
                left: Math.min(
                  numeral.anchor.right - 30 * layoutScale,
                  width - pad - 70 * layoutScale,
                ),
                top: numeral.anchor.capTop + 12 * layoutScale,
              },
            ]}
          >
            <WordSticker size={76 * layoutScale} testID="share-poster-stamp" word={stamp} />
          </View>
        ) : null}
        {goatPose ? (
          <PosterGoat
            anchor={numeral.anchor}
            boxWidth={width}
            obstacles={obstacles}
            inset={pad}
            pose={goatPose}
            width={(goatPose === 'flex' ? 88 : 84) * layoutScale}
          />
        ) : null}
      </View>
    </View>
  );
}

function PosterRunLine({
  runDays,
  runLine,
  labelStyle,
}: {
  runDays?: number | null;
  runLine?: string | null;
  labelStyle: TextStyle[];
}) {
  if (runDays != null && runDays >= 2) {
    const runStyle = StyleSheet.flatten(labelStyle) as TextStyle;
    return (
      <View style={styles.posterRunRow} testID="share-poster-run-line">
        <RollingNumber format={String} style={runStyle} value={runDays} />
        <SharePosterText style={labelStyle}> days running</SharePosterText>
      </View>
    );
  }

  if (runLine) {
    return <SharePosterText style={labelStyle}>{runLine}</SharePosterText>;
  }

  return null;
}

/** Full-bleed path silhouette — shape of the walk, no street map. */
function PosterRoute({
  points,
  pathStroke,
  width,
  height,
}: {
  points: ShareRoutePoint[];
  pathStroke: string;
  width: number;
  height: number;
}) {
  const routePad = ROUTE_PADDING * (width / SHARE_POSTER_WIDTH);
  const fitted = fitRouteToViewBox(points, width, height, routePad);
  if (!fitted) {
    return null;
  }

  const strokeWidth = 3.5 * (width / SHARE_POSTER_WIDTH);

  return (
    <Svg
      height={height}
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      testID="share-poster-route"
      viewBox={`0 0 ${fitted.viewBoxWidth} ${fitted.viewBoxHeight}`}
      width={width}
    >
      <Path
        d={fitted.pathD}
        fill="none"
        stroke={pathStroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={0.92}
        strokeWidth={strokeWidth}
      />
      <Circle
        cx={fitted.start.x}
        cy={fitted.start.y}
        fill={pathStroke}
        fillOpacity={0.45}
        r={5 * (width / SHARE_POSTER_WIDTH)}
      />
      <Circle
        cx={fitted.end.x}
        cy={fitted.end.y}
        fill={pathStroke}
        r={6 * (width / SHARE_POSTER_WIDTH)}
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  scene: {
    flex: 1,
    minHeight: 0,
  },
  stamp: {
    position: 'absolute',
    zIndex: 3,
  },
  /**
   * Outer shell keeps type outside a hard clip so emoji paint on iOS. Round
   * preview still gets a soft silhouette via fill radius + shell radius.
   */
  shell: {},
  fill: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  type: {
    flex: 1,
  },
  posterTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 1,
  },
  posterLabel: {
    fontWeight: fontWeight.medium,
  },
  posterValue: {
    fontWeight: fontWeight.semibold,
    marginTop: 'auto',
    zIndex: 1,
  },
  posterUnit: {
    zIndex: 1,
  },
  posterFacts: {
    flexDirection: 'row',
    zIndex: 1,
  },
  posterFact: {
    flex: 1,
    gap: 2,
  },
  posterFactValue: {
    fontWeight: fontWeight.semibold,
  },
  posterFactLabel: {
    fontWeight: fontWeight.medium,
  },
  posterBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    zIndex: 1,
  },
  posterRunRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 0,
  },
});
