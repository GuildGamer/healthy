import { compactValue } from '@/lib/compact-count';
import { fontSize, fontWeight, spacing } from '@product/brand';
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ShareBrandLockup } from '@/components/share/ShareBrandLockup';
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

/**
 * The card progress and whole-day shares send. A single finish has its own cards
 * (`activity-cards`). Capture twins keep the design size.
 */
export function SharePosterCard({
  poster,
  runLine,
  fillId,
  corners = 'round',
  width = SHARE_POSTER_WIDTH,
  height = SHARE_POSTER_HEIGHT,
  scene,
  testID = 'share-poster-image',
}: {
  poster: SharePoster;
  /** "2 days on", beside the brand. */
  runLine?: string | null;
  /** Optional colour override from the share fill carousel. */
  fillId?: ShareFillId;
  /** Preview stays rounded; the capture twin is square. */
  corners?: ShareCorners;
  width?: number;
  height?: number;
  /**
   * A scene between the top row and the numeral (the day's fan of cards). It is
   * given the measured space; the numeral drops to its compact size.
   */
  scene?: (size: { width: number; height: number }) => ReactNode;
  testID?: string;
}) {
  const { deckCards } = useTheme();
  const chosen = fillId ? shareFillStyle(fillId) : null;
  const themeFill = poster.kind === 'streak' ? deckCards.streak : deckCards[poster.kind];
  const fill = chosen?.backgroundColor ?? themeFill;
  const ink = chosen
    ? { text: chosen.text, subtext: chosen.subtext, track: chosen.track }
    : deckCards;
  const layoutScale = width / SHARE_POSTER_WIDTH;
  const value = compactValue(poster.value);
  const baseValue = posterValueMetrics(value, Boolean(scene));
  const valueMetrics = {
    fontSize: baseValue.fontSize * layoutScale,
    letterSpacing: baseValue.letterSpacing * layoutScale,
    lineHeight: baseValue.lineHeight * layoutScale,
  };
  const labelStyle = [
    styles.posterLabel,
    { color: ink.subtext, fontSize: fontSize.sm * layoutScale },
  ];
  const corner = poster.corner ?? weekdayName(posterWhen(poster));
  // Corners stay at one fixed radius at any preview size, so every card matches.
  const radius = corners === 'round' ? SHARE_POSTER_RADIUS : 0;
  const pad = SHARE_POSTER_PADDING * layoutScale;
  const brandHeight = Math.round(40 * layoutScale);
  const [sceneSize, setSceneSize] = useState<{ width: number; height: number } | null>(null);

  return (
    <View
      style={[
        styles.shell,
        { width, height },
        corners === 'round' ? { borderRadius: radius } : null,
      ]}
      testID={testID}
    >
      <View style={[styles.fill, { backgroundColor: fill, borderRadius: radius }]} />
      <View style={[styles.type, { padding: pad }]}>
        <View style={styles.posterTop}>
          <SharePosterText style={labelStyle}>{poster.label}</SharePosterText>
          <SharePosterText style={labelStyle}>{corner}</SharePosterText>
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
          style={[styles.posterValue, { color: ink.text }, valueMetrics]}
        >
          {value}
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
                  {compactValue(fact.value)}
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
          {runLine ? <SharePosterText style={labelStyle}>{runLine}</SharePosterText> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    flex: 1,
    minHeight: 0,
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
});
