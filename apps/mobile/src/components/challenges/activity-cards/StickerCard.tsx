import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Rect } from 'react-native-svg';
import { displayFontFamily } from '@/lib/fonts';
import { fitRouteToViewBox, type ShareRoutePoint } from '@/lib/share-route-path';
import { ACTIVITY_CARD_COPY } from './card-copy';
import { CARD_CREAM, CARD_INK, CARD_SHADOW_OPACITY, type CardColour } from './card-colors';
import type { ActivityCardContent } from './card-content';
import {
  type ActivityCardSize,
  CARD_HEIGHT,
  CARD_WIDTH,
  CardSurface,
  CardWordmark,
  wordmarkWidth,
} from './CardSurface';
import { CardTags } from './CardTags';
import { DayCards } from './DayCards';
import { canLetter, FIGURE_HEIGHT, fitLettering } from './lettering-layout';
import { Lettering } from './Lettering';

const CENTRE = CARD_WIDTH / 2;
const EDGE = { number: 26, label: 32 };
/**
 * Every number is centred on `middle`, so a small one still fills the same spot.
 * A total's burst carries its dates, so there the number sits lower and smaller,
 * out from under it.
 */
const FINISH = { size: 236, width: 312, middle: 176, burst: { x: 234, y: 10 } };
const TOTAL = { size: 206, width: 274, middle: 184, burst: { x: 240, y: 4 } };
const TRACKING = -0.04;
const BURST = 116;
const BURST_TEXT = 84;
const MAP = { x: 196, y: 336, width: 144, height: 104 };
const MAP_PADDING = 24;
const ROUTE_RED = '#E4422F';

const BURST_POINTS = Array.from({ length: 28 }, (_, index) => {
  const reach = index % 2 === 0 ? 56 : 45;
  const angle = (Math.PI * index) / 14;
  const at = (turn: number) => (BURST / 2 + reach * turn).toFixed(1);
  return `${at(Math.cos(angle))},${at(Math.sin(angle))}`;
}).join(' ');

/** Loud die-cut stickers slapped on a page of one colour. */
export function StickerCard({
  content,
  colour,
  shownValue = content.value,
  routePoints,
  testID,
  ...size
}: ActivityCardSize & {
  content: ActivityCardContent;
  colour: CardColour;
  shownValue?: string;
  routePoints?: readonly ShareRoutePoint[];
  testID?: string;
}) {
  const s = size.width / CARD_WIDTH;
  const place = content.tags ? TOTAL : FINISH;
  const numberSize = fitLettering(content.value, place.size, place.width, TRACKING);
  const labelY = 284 + numberSize * 0.115;
  const labelSize = fitLettering(content.whatShort, 68, 292, TRACKING);
  const isLettered = !content.isWord && canLetter(content.whatShort);

  return (
    <CardSurface
      {...size}
      color={colour.page}
      label={ACTIVITY_CARD_COPY.spoken(content.value, content.what)}
      testID={testID}
    >
      <Svg height={size.height} viewBox={`0 0 ${CARD_WIDTH} ${CARD_HEIGHT}`} width={size.width}>
        <WordSticker
          color={colour.number}
          edge={EDGE.number}
          size={numberSize}
          text={shownValue}
          tilt={-7}
          y={place.middle + (numberSize * FIGURE_HEIGHT) / 2}
        />
        {isLettered ? (
          <WordSticker
            color={CARD_INK}
            edge={EDGE.label}
            size={labelSize}
            text={content.whatShort}
            tilt={4}
            y={labelY}
          />
        ) : null}
        <Shadowed
          shape={<Polygon fill={CARD_INK} points={BURST_POINTS} />}
          transform={`translate(${place.burst.x} ${place.burst.y}) rotate(13 ${BURST / 2} ${BURST / 2})`}
        >
          <Polygon
            fill={colour.burst}
            points={BURST_POINTS}
            stroke={CARD_CREAM}
            strokeLinejoin="round"
            strokeWidth={5}
          />
          {content.burst.map((line, index) => (
            <Lettering
              anchor="middle"
              fill={CARD_INK}
              key={line}
              size={fitLettering(line, 21, BURST_TEXT)}
              text={line}
              x={BURST / 2}
              y={55 + index * 22}
            />
          ))}
        </Shadowed>
        <Plate height={46} tilt={-4} width={wordmarkWidth(22) + 34} x={24} y={374}>
          <CardWordmark color={CARD_INK} height={22} x={17} y={12} />
        </Plate>
        {content.dayCards ? (
          <DayCards
            edge={4}
            kinds={content.dayCards}
            width={content.dayCards.length > 3 ? 46 : 54}
            x={268}
            y={388}
          />
        ) : null}
        {content.tags ? <CardTags tags={content.tags} /> : null}
        {content.oldBest ? <OldBest value={content.oldBest} /> : null}
        {routePoints && routePoints.length > 1 ? <RouteMap points={routePoints} /> : null}
      </Svg>
      {isLettered ? null : (
        <View style={[styles.labelRow, { top: 246 * s, paddingHorizontal: 24 * s }]}>
          <Text
            adjustsFontSizeToFit
            allowFontScaling={false}
            minimumFontScale={0.6}
            numberOfLines={3}
            style={[
              styles.label,
              {
                borderRadius: 18 * s,
                fontSize: 27 * s,
                lineHeight: 32 * s,
                paddingHorizontal: 18 * s,
                paddingVertical: 12 * s,
              },
            ]}
          >
            {content.whatShort}
          </Text>
        </View>
      )}
    </CardSurface>
  );
}

/** A shape with a hard little shadow under it, drawn rather than blurred so every phone agrees. */
function Shadowed({
  shape,
  transform,
  children,
}: {
  shape: ReactNode;
  transform: string;
  children: ReactNode;
}) {
  return (
    <>
      <G opacity={CARD_SHADOW_OPACITY} transform={`translate(0 6) ${transform}`}>
        {shape}
      </G>
      <G transform={transform}>{children}</G>
    </>
  );
}

function WordSticker({
  text,
  y,
  size,
  color,
  edge,
  tilt,
}: {
  text: string;
  y: number;
  size: number;
  color: string;
  edge: number;
  tilt: number;
}) {
  const shared = { anchor: 'middle', size, text, tracking: TRACKING, x: CENTRE, y } as const;
  return (
    <Shadowed
      shape={<Lettering {...shared} fill={CARD_INK} outline={{ color: CARD_INK, width: edge }} />}
      transform={`rotate(${tilt} ${CENTRE} ${y - (size * FIGURE_HEIGHT) / 2})`}
    >
      <Lettering {...shared} fill={color} outline={{ color: CARD_CREAM, width: edge }} />
    </Shadowed>
  );
}

function Plate({
  x,
  y,
  width,
  height,
  tilt,
  children,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  tilt: number;
  children: ReactNode;
}) {
  const box = { width, height, rx: 16 };
  return (
    <Shadowed
      shape={<Rect {...box} fill={CARD_INK} />}
      transform={`translate(${x} ${y}) rotate(${tilt} ${width / 2} ${height / 2})`}
    >
      <Rect {...box} fill={CARD_CREAM} />
      {children}
    </Shadowed>
  );
}

/** The number that just fell, struck out. */
function OldBest({ value }: { value: string }) {
  return (
    <Plate height={54} tilt={7} width={92} x={244} y={374}>
      <Lettering
        anchor="middle"
        fill="#8A8371"
        size={fitLettering(value, 30, 70)}
        text={value}
        x={46}
        y={38}
      />
      <Rect
        fill={ROUTE_RED}
        height={5}
        rx={2.5}
        transform="rotate(-9 46 27)"
        width={68}
        x={12}
        y={25}
      />
    </Plate>
  );
}

/** The shape of the walk, from a ring to a pin. No streets, and no ends of the real route. */
function RouteMap({ points }: { points: readonly ShareRoutePoint[] }) {
  const route = fitRouteToViewBox(points, MAP.width, MAP.height, MAP_PADDING);
  if (!route) {
    return null;
  }

  return (
    <G testID="share-card-route">
      <Plate height={MAP.height} tilt={5} width={MAP.width} x={MAP.x} y={MAP.y}>
        <Path
          d={route.pathD}
          fill="none"
          stroke={ROUTE_RED}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={6}
        />
        <Circle
          cx={route.start.x}
          cy={route.start.y}
          fill={CARD_CREAM}
          r={6.5}
          stroke={CARD_INK}
          strokeWidth={4}
        />
        <G transform={`translate(${route.end.x} ${route.end.y}) scale(0.8)`}>
          <Path d="M0 0C-5-10-15-17-15-28A15 15 0 1 1 15-28C15-17 5-10 0 0Z" fill={CARD_INK} />
          <Circle cx={0} cy={-28} fill={CARD_CREAM} r={5.5} />
        </G>
      </Plate>
    </G>
  );
}

const styles = StyleSheet.create({
  labelRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    transform: [{ rotate: '3deg' }],
  },
  label: {
    backgroundColor: CARD_CREAM,
    color: CARD_INK,
    fontFamily: displayFontFamily,
    overflow: 'hidden',
    textAlign: 'center',
  },
});
