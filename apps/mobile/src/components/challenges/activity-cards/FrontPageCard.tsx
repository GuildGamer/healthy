import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { displayFontFamily } from '@/lib/fonts';
import { ACTIVITY_CARD_COPY } from './card-copy';
import type { CardColour } from './card-colors';
import type { ActivityCardContent } from './card-content';
import {
  type ActivityCardSize,
  CARD_HEIGHT,
  CARD_WIDTH,
  CardSurface,
  CardWordmark,
  wordmarkWidth,
} from './CardSurface';
import { FIGURE_HEIGHT, fitLettering } from './lettering-layout';
import { Lettering } from './Lettering';

const NEWSPRINT = '#F3ECDD';
const PRESS_BLACK = '#14110D';
const MARGIN = 24;
const PICTURE = { y: 80, height: 206 };
const TRACKING = -0.05;
const HEADLINE_SIZE = 38;
const HEADLINE_TRACKING = -0.035;

/** Tomorrow's paper: one number, one headline. */
export function FrontPageCard({
  content,
  colour,
  shownValue = content.value,
  testID,
  ...size
}: ActivityCardSize & {
  content: ActivityCardContent;
  colour: CardColour;
  shownValue?: string;
  testID?: string;
}) {
  const s = size.width / CARD_WIDTH;
  const valueSize = fitLettering(content.value, 196, 280, TRACKING);
  const lines = content.headline.filter((line) => line.length > 0);
  // Both lines take the size of the longer one, so the headline stays one voice.
  const headlineSize = content.isWord
    ? HEADLINE_SIZE
    : Math.min(
        ...lines.map((line) =>
          fitLettering(line, HEADLINE_SIZE, CARD_WIDTH - MARGIN * 2 - 4, HEADLINE_TRACKING),
        ),
      );

  return (
    <CardSurface
      {...size}
      color={NEWSPRINT}
      label={ACTIVITY_CARD_COPY.spoken(content.value, content.what)}
      testID={testID}
    >
      <Svg height={size.height} viewBox={`0 0 ${CARD_WIDTH} ${CARD_HEIGHT}`} width={size.width}>
        <CardWordmark
          color={PRESS_BLACK}
          height={32}
          x={(CARD_WIDTH - wordmarkWidth(32)) / 2}
          y={20}
        />
        <Rect fill={PRESS_BLACK} height={4} width={CARD_WIDTH - MARGIN * 2} x={MARGIN} y={64} />
        <Rect
          fill={colour.page}
          height={PICTURE.height}
          width={CARD_WIDTH - MARGIN * 2}
          x={MARGIN}
          y={PICTURE.y}
        />
        <Lettering
          anchor="middle"
          fill={NEWSPRINT}
          size={valueSize}
          text={shownValue}
          tracking={TRACKING}
          x={CARD_WIDTH / 2}
          y={PICTURE.y + PICTURE.height / 2 + (valueSize * FIGURE_HEIGHT) / 2}
        />
      </Svg>
      <View style={[styles.headline, { left: MARGIN * s, right: MARGIN * s, top: 300 * s }]}>
        {lines.map((line) => (
          <Text
            adjustsFontSizeToFit
            allowFontScaling={false}
            key={line}
            minimumFontScale={0.5}
            numberOfLines={lines.length > 1 ? 1 : 3}
            style={[
              styles.line,
              {
                fontSize: headlineSize * s,
                lineHeight: headlineSize * 1.1 * s,
                letterSpacing: headlineSize * HEADLINE_TRACKING * s,
              },
            ]}
          >
            {line}
          </Text>
        ))}
      </View>
    </CardSurface>
  );
}

const styles = StyleSheet.create({
  headline: {
    position: 'absolute',
  },
  line: {
    color: PRESS_BLACK,
    fontFamily: displayFontFamily,
  },
});
