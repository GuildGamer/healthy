import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { STICKER_SHAPES } from '@/components/stickers/sticker-shapes';
import { displayFontFamily } from '@/lib/fonts';

/** Word stickers are amber: they are not about one activity. */
const WORD_STICKER_FILL = '#F2B33D';
const WORD_STICKER_INK = '#0B1220';

/**
 * A small die-cut sticker slapped on a share card with a word on it ("New PB",
 * "1st"). Stickers on a card carry words, not the goat: one goat per card.
 */
export function WordSticker({
  word,
  size,
  tilt = 10,
  testID,
}: {
  word: string;
  size: number;
  /** Degrees, clockwise: it looks slapped on, never squared up. */
  tilt?: number;
  testID?: string;
}) {
  // Two short words stack; one word stays on a line.
  const lines = word.split(' ');
  const fontSize = (lines.length > 1 ? 0.2 : 0.26) * size;

  return (
    <View
      accessibilityLabel={word}
      accessible
      pointerEvents="none"
      style={[{ width: size, height: size, transform: [{ rotate: `${tilt}deg` }] }, styles.shadow]}
      testID={testID}
    >
      <Svg height={size} style={StyleSheet.absoluteFill} viewBox="0 0 100 100" width={size}>
        <Path
          d={STICKER_SHAPES.scallop}
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeLinejoin="round"
          strokeWidth={9}
        />
        <Path d={STICKER_SHAPES.scallop} fill={WORD_STICKER_FILL} />
      </Svg>
      <View style={styles.words}>
        {lines.map((line) => (
          <Text key={line} style={[styles.word, { fontSize, lineHeight: fontSize * 1.02 }]}>
            {line.toUpperCase()}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 3,
    shadowOffset: { width: 1, height: 2 },
    elevation: 3,
  },
  words: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 2,
  },
  word: {
    color: WORD_STICKER_INK,
    fontFamily: displayFontFamily,
    textAlign: 'center',
  },
});
