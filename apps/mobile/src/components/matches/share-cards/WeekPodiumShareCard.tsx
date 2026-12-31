import type { MatchBoard } from '@product/client';
import { fontWeight } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { ordinal } from '@/components/home/today-labels';
import { displayFontFamily } from '@/lib/fonts';
import { WEEK_COPY } from '../match-copy';
import { cardWeeks, type WeekPodium } from '../week-podiums';
import { accoladeCardColors } from './card-colors';
import { cardLabel } from './card-label';
import {
  CARD_DESIGN_WIDTH,
  CARD_FLOOR,
  CardBlock,
  CardHeadline,
  type CardSize,
  CardStage,
} from './CardStage';

const EDGE = 10;
const GAP = 4;
const MAX_COLUMN = 104;
const LID = 16;
/** A higher place stands taller, as on the podium. */
const TOP_BY_RANK: Readonly<Record<number, number>> = { 1: 250, 2: 290, 3: 310 };
const EMPTY_TOP = 350;
const WEEK_LINE = 19;

/** Every week of the contest in a row, with a block where you made the podium. */
export function WeekPodiumShareCard({
  board,
  podium,
  ...size
}: CardSize & { board: MatchBoard; podium: WeekPodium }) {
  const person = board.standings.find((row) => row.userId === podium.userId);
  if (!person) {
    return null;
  }

  const colors = accoladeCardColors(board);
  const s = size.width / CARD_DESIGN_WIDTH;
  const weeks = cardWeeks(podium);
  const room = CARD_DESIGN_WIDTH - EDGE * 2 - GAP * (weeks.length - 1);
  const column = Math.min(room / weeks.length, MAX_COLUMN);
  const left = (CARD_DESIGN_WIDTH - column * weeks.length - GAP * (weeks.length - 1)) / 2;
  const { best, places } = podium;
  const title =
    places.length > 1
      ? WEEK_COPY.cardMany(places.length)
      : best.rank === 1
        ? WEEK_COPY.cardWon(best.week)
        : WEEK_COPY.cardPlace(ordinal(best.rank), best.week);

  return (
    <CardStage {...size} colors={colors} raysY={240} testID="week-podium-share-card">
      <CardHeadline
        colors={colors}
        label={`${person.displayName} · ${cardLabel(board)}`}
        size={52}
        title={title}
        width={size.width}
      />
      {weeks.map(({ week, rank }, index) => {
        const x = left + index * (column + GAP);
        const isBest = week === best.week;
        const paint = isBest ? colors.you : colors.behind;
        return (
          <View key={week} style={StyleSheet.absoluteFill}>
            {rank === null ? (
              <View
                style={[
                  styles.empty,
                  {
                    left: x * s,
                    top: EMPTY_TOP * s,
                    width: column * s,
                    height: (CARD_FLOOR - EMPTY_TOP + 4) * s,
                    borderColor: colors.behind.front,
                    borderRadius: 6 * s,
                    borderWidth: 2 * s,
                  },
                ]}
              />
            ) : (
              <CardBlock
                cardWidth={size.width}
                faceSize={66}
                figure=""
                figureSize={29}
                paint={paint}
                person={isBest ? person : undefined}
                ring={colors.ring}
                shape={{
                  x,
                  width: column,
                  top: TOP_BY_RANK[rank] ?? EMPTY_TOP,
                  lid: LID,
                  slant: [0.11, 0.11],
                }}
              />
            )}
            <View
              style={[
                styles.words,
                {
                  left: x * s,
                  top: (rank === null ? EMPTY_TOP + 18 : (TOP_BY_RANK[rank] ?? 0) + LID + 11) * s,
                  width: column * s,
                },
              ]}
            >
              {rank === null ? null : (
                <Text
                  adjustsFontSizeToFit
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={[styles.place, { color: paint.ink, fontSize: 29 * s, lineHeight: 31 * s }]}
                >
                  {ordinal(rank)}
                </Text>
              )}
              <Text
                adjustsFontSizeToFit
                allowFontScaling={false}
                numberOfLines={1}
                style={[
                  styles.week,
                  {
                    color: rank === null ? colors.you.front : paint.ink,
                    fontSize: 14 * s,
                    lineHeight: WEEK_LINE * s,
                    marginTop: rank === null ? 0 : 3 * s,
                  },
                ]}
              >
                {WEEK_COPY.week(week)}
              </Text>
            </View>
          </View>
        );
      })}
    </CardStage>
  );
}

const styles = StyleSheet.create({
  empty: {
    position: 'absolute',
    borderStyle: 'dashed',
  },
  words: {
    position: 'absolute',
    alignItems: 'center',
  },
  place: {
    fontFamily: displayFontFamily,
    letterSpacing: -0.8,
  },
  week: {
    fontWeight: fontWeight.semibold,
  },
});
