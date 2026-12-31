import { fontWeight } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';
import { displayFontFamily } from '@/lib/fonts';
import { ACTIVITY_CARD_COPY } from './card-copy';
import { CARD_INK, type CardColour } from './card-colors';
import type { ActivityCardContent } from './card-content';
import { type ActivityCardSize, CARD_WIDTH, CardSurface, CardWordmark } from './CardSurface';
import { DayCards } from './DayCards';
import { fitLettering } from './lettering-layout';
import { Lettering } from './Lettering';

const TICKET = { x: 34, y: 26, width: 292, height: 398, corner: 20, tear: 286, notch: 14 };
const PAD = 22;
const TRACKING = -0.06;
const PAPER = '#FFFDF6';
/** A new best is printed on gold. */
const GOLD = '#FFD23F';
const SHADOW_ROOM = 20;
/** Where a day's little cards end, across from the wordmark. */
const DAY_CARDS_RIGHT = 265;
const BARS = 22;
const GOLD_BARS = 30;

/** A ticket with a bite out of each side where it tears. */
function ticketPath(): string {
  const { width: w, height: h, corner: r, tear, notch: n } = TICKET;
  return [
    `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${tear - n}`,
    `A${n} ${n} 0 0 0 ${w} ${tear + n}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}`,
    `H${r}A${r} ${r} 0 0 1 0 ${h - r}V${tear + n}`,
    `A${n} ${n} 0 0 0 0 ${tear - n}V${r}A${r} ${r} 0 0 1 ${r} 0Z`,
  ].join('');
}

const TICKET_PATH = ticketPath();

export function TicketCard({
  content,
  colour,
  shownValue = content.value,
  testID,
  ...size
}: ActivityCardSize & {
  content: ActivityCardContent;
  colour: CardColour;
  /** The number on the way up. The space is always kept for the final one. */
  shownValue?: string;
  testID?: string;
}) {
  const s = size.width / CARD_WIDTH;
  const inner = TICKET.width - PAD * 2;
  const isGold = content.oldBest !== null;
  // Gold on the yellow page would melt into it.
  const paper = isGold && colour.page !== GOLD ? GOLD : PAPER;
  const bars = isGold ? GOLD_BARS : BARS;
  const valueSize = fitLettering(content.value, 150, inner, TRACKING);
  const barWidth = (index: number) => (index % 3 === 0 ? 8 : 5);
  const inked = Array.from({ length: bars }, (_, index) => barWidth(index));
  const gap = (inner - inked.reduce((sum, width) => sum + width, 0)) / (bars - 1);

  return (
    <CardSurface
      {...size}
      color={colour.page}
      label={ACTIVITY_CARD_COPY.spoken(content.value, content.what)}
      testID={testID}
    >
      <View
        style={[
          styles.ticket,
          {
            left: TICKET.x * s,
            top: TICKET.y * s,
            width: TICKET.width * s,
            height: TICKET.height * s,
          },
        ]}
      >
        <Svg
          height={(TICKET.height + SHADOW_ROOM) * s}
          style={styles.art}
          viewBox={`0 0 ${TICKET.width} ${TICKET.height + SHADOW_ROOM}`}
          width={TICKET.width * s}
        >
          <Path d={TICKET_PATH} fill={CARD_INK} fillOpacity={0.1} transform="translate(0 14)" />
          <Path d={TICKET_PATH} fill={CARD_INK} fillOpacity={0.16} transform="translate(0 8)" />
          <Path d={TICKET_PATH} fill={paper} />
          <CardWordmark color={CARD_INK} height={22} x={PAD} y={24} />
          {content.dayCards ? (
            <DayCards
              edge={2.5}
              kinds={content.dayCards}
              width={28}
              x={DAY_CARDS_RIGHT - content.dayCards.length * 8.5}
              y={36}
            />
          ) : null}
          <Lettering
            fill={CARD_INK}
            size={valueSize}
            text={shownValue}
            tracking={TRACKING}
            x={PAD}
            y={content.isWord ? 164 : 200}
          />
          {content.isWord ? null : (
            <Lettering
              fill={CARD_INK}
              size={fitLettering(content.what, 31, inner, -0.02)}
              text={content.what}
              tracking={-0.02}
              x={PAD}
              y={254}
            />
          )}
          <Line
            stroke={CARD_INK}
            strokeDasharray="9 6"
            strokeOpacity={0.28}
            strokeWidth={3}
            x1={24}
            x2={TICKET.width - 24}
            y1={TICKET.tear}
            y2={TICKET.tear}
          />
          {inked.map((width, index) => (
            <Rect
              fill={CARD_INK}
              height={44}
              key={index}
              width={width}
              x={PAD + inked.slice(0, index).reduce((sum, bar) => sum + bar + gap, 0)}
              y={336}
            />
          ))}
        </Svg>
        {content.isWord ? (
          <Text
            adjustsFontSizeToFit
            allowFontScaling={false}
            minimumFontScale={0.6}
            numberOfLines={3}
            style={[
              styles.title,
              {
                left: PAD * s,
                top: 184 * s,
                width: inner * s,
                fontSize: 25 * s,
                lineHeight: 30 * s,
              },
            ]}
          >
            {content.what}
          </Text>
        ) : null}
        <Text
          adjustsFontSizeToFit
          allowFontScaling={false}
          numberOfLines={1}
          style={[
            styles.foot,
            { left: PAD * s, top: 302 * s, width: inner * s, fontSize: 17 * s, lineHeight: 22 * s },
          ]}
        >
          {content.foot}
        </Text>
      </View>
    </CardSurface>
  );
}

const styles = StyleSheet.create({
  ticket: {
    position: 'absolute',
    transform: [{ rotate: '-3deg' }],
  },
  art: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  title: {
    position: 'absolute',
    color: CARD_INK,
    fontFamily: displayFontFamily,
    letterSpacing: -0.4,
  },
  foot: {
    position: 'absolute',
    color: CARD_INK,
    fontWeight: fontWeight.semibold,
  },
});
