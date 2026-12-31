import type { MatchStanding } from '@product/client';
import { fontWeight } from '@product/brand';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SharePosterText } from '@/components/challenges/SharePosterText';
import type { ShareCorners } from '@/components/challenges/GymPhotoShareCard';
import { SHARE_POSTER_RADIUS } from '@/components/challenges/share-poster-size';
import { BeatsetWordmark } from '@/components/icons';
import { RayBurst } from '@/components/podium';
import { displayFontFamily } from '@/lib/fonts';
import { GroupFace } from '../GroupFace';
import type { CardBlockPaint, CardColors } from './card-colors';

/** Drawn on a 360 x 450 card; every size scales from it. */
export const CARD_DESIGN_WIDTH = 360;
/** Blocks stand here; below it is the strip with the wordmark. */
export const CARD_FLOOR = 404;

/** Each line's box is taller than the step between lines, so a "g" keeps its tail. */
const LINE_BOX = 1.24;
const LINE_STEP = 1.02;

export type CardSize = { width: number; height: number; corners?: ShareCorners };

/** The page, its rays and the floor. Children stand between the two. */
export function CardStage({
  width,
  height,
  corners = 'round',
  colors,
  raysY,
  children,
  testID,
}: CardSize & {
  colors: CardColors;
  raysY: number;
  children: ReactNode;
  testID: string;
}) {
  const s = width / CARD_DESIGN_WIDTH;
  const radius = 330 * s;
  return (
    <View
      style={[
        styles.card,
        {
          width,
          height,
          backgroundColor: colors.page,
          borderRadius: corners === 'round' ? SHARE_POSTER_RADIUS : 0,
        },
      ]}
      testID={testID}
    >
      <View style={[styles.placed, { left: width / 2 - radius, top: raysY * s - radius }]}>
        <RayBurst color={colors.rays} radius={radius} />
      </View>
      {children}
      <View style={[styles.floor, { top: CARD_FLOOR * s, backgroundColor: colors.floor }]}>
        <BeatsetWordmark color={colors.text} height={19 * s} />
      </View>
    </View>
  );
}

/** What it was, the big line, and the quiet one under it. */
export function CardHeadline({
  width,
  label,
  title,
  detail,
  size,
  colors,
}: {
  width: number;
  label: string;
  title: string;
  detail?: string;
  size: number;
  colors: CardColors;
}) {
  const s = width / CARD_DESIGN_WIDTH;
  return (
    <View style={[styles.head, { top: 24 * s, paddingHorizontal: 20 * s }]}>
      <SharePosterText
        numberOfLines={1}
        style={[styles.label, { color: colors.subtext, fontSize: 14 * s, lineHeight: 19 * s }]}
      >
        {label}
      </SharePosterText>
      <View style={{ marginTop: (7 - (size * (LINE_BOX - LINE_STEP)) / 2) * s }}>
        {title.split('\n').map((line, index) => (
          <Text
            adjustsFontSizeToFit
            allowFontScaling={false}
            key={line}
            minimumFontScale={0.5}
            numberOfLines={1}
            style={[
              styles.title,
              {
                color: colors.text,
                fontSize: size * s,
                lineHeight: size * LINE_BOX * s,
                marginTop: index === 0 ? 0 : -size * (LINE_BOX - LINE_STEP) * s,
              },
            ]}
          >
            {line}
          </Text>
        ))}
      </View>
      {detail ? (
        <Text
          adjustsFontSizeToFit
          allowFontScaling={false}
          numberOfLines={1}
          style={[
            styles.detail,
            { color: colors.subtext, fontSize: 15 * s, lineHeight: 20 * s, marginTop: 2 * s },
          ]}
        >
          {detail}
        </Text>
      ) : null}
    </View>
  );
}

export type CardBlockShape = {
  x: number;
  width: number;
  top: number;
  lid: number;
  /** How far the lid leans in on each side. */
  slant: readonly [left: number, right: number];
};

/** A block standing on the floor, with what it says and who is on it. */
export function CardBlock({
  cardWidth,
  shape,
  paint,
  figure,
  figureSize,
  note,
  person,
  faceSize = 0,
  faceGap = 8,
  ring = null,
  children,
}: {
  cardWidth: number;
  shape: CardBlockShape;
  paint: CardBlockPaint;
  figure: string;
  figureSize: number;
  note?: string;
  person?: MatchStanding;
  faceSize?: number;
  faceGap?: number;
  ring?: string | null;
  children?: ReactNode;
}) {
  const s = cardWidth / CARD_DESIGN_WIDTH;
  const width = shape.width * s;
  const ringWidth = ring ? 4 * s : 0;
  return (
    <>
      <View
        style={[
          styles.placed,
          {
            left: shape.x * s,
            top: shape.top * s,
            width,
            borderBottomWidth: shape.lid * s,
            borderLeftWidth: width * shape.slant[0],
            borderRightWidth: width * shape.slant[1],
            borderBottomColor: paint.lid,
          },
          styles.lid,
        ]}
      />
      <View
        style={[
          styles.front,
          {
            left: shape.x * s,
            top: (shape.top + shape.lid + 2) * s,
            width,
            height: (CARD_FLOOR - shape.top - shape.lid - 2) * s,
            backgroundColor: paint.front,
          },
        ]}
      >
        {figure ? (
          <Text
            adjustsFontSizeToFit
            allowFontScaling={false}
            numberOfLines={1}
            style={[
              styles.figure,
              { color: paint.ink, fontSize: figureSize * s, lineHeight: figureSize * 1.06 * s },
            ]}
          >
            {figure}
          </Text>
        ) : null}
        {note ? (
          <Text
            adjustsFontSizeToFit
            allowFontScaling={false}
            numberOfLines={1}
            style={[
              styles.note,
              { color: paint.ink, fontSize: 17 * s, lineHeight: 21 * s, marginTop: 4 * s },
            ]}
          >
            {note}
          </Text>
        ) : null}
      </View>
      {person ? (
        <View
          style={[
            styles.placed,
            {
              left: (shape.x + shape.width / 2 - faceSize / 2) * s - ringWidth,
              top: (shape.top - faceSize - faceGap) * s - ringWidth,
              borderWidth: ringWidth,
              borderColor: ring ?? 'transparent',
              borderRadius: faceSize * s,
            },
          ]}
        >
          <GroupFace
            image={person.image}
            look="lit"
            name={person.displayName}
            size={faceSize * s}
            userId={person.userId}
          />
        </View>
      ) : null}
      {children}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  placed: {
    position: 'absolute',
  },
  floor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  head: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  label: {
    fontWeight: fontWeight.semibold,
    textAlign: 'center',
  },
  title: {
    fontFamily: displayFontFamily,
    letterSpacing: -0.8,
    textAlign: 'center',
  },
  detail: {
    textAlign: 'center',
  },
  lid: {
    height: 0,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderStyle: 'solid',
  },
  front: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  figure: {
    fontFamily: displayFontFamily,
    letterSpacing: -1.5,
    textAlign: 'center',
  },
  note: {
    fontWeight: fontWeight.semibold,
    textAlign: 'center',
  },
});
