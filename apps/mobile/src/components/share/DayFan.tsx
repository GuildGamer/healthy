import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { DeckCardKind } from '@/components/deck';
import { useTheme } from '@/theme';

const GOAT_CELEBRATE = require('../../../assets/mascot/share/goat-celebrate.webp');
const GOAT_ASPECT = 600 / 595;
/** Up to four cards fan out; more would stop reading as "the day's cards". */
const MAX_CARDS = 4;

/**
 * The day's finished cards fanned out in their activity colours, each with a
 * white edge and a done tick, and the goat's victory jump in front. No shadow
 * under him: he is in the air, in front of the cards.
 */
export function DayFan({
  kinds,
  width,
  height,
  testID,
}: {
  kinds: DeckCardKind[];
  width: number;
  height: number;
  testID?: string;
}) {
  const { deckCards } = useTheme();
  const shown = kinds.slice(0, MAX_CARDS);
  if (shown.length === 0 || height < 64) {
    return null;
  }

  const cardH = Math.min(height * 0.82, 92);
  const cardW = cardH * 0.72;
  const spread = 22;
  const middle = (shown.length - 1) / 2;
  const goatW = Math.min(height * 1.05, width * 0.42);
  const goatH = goatW / GOAT_ASPECT;
  // The cards fan out in the room left of the goat; his hand may just touch the last one.
  const fanWidth = width - goatW * 0.85;
  const step = Math.min(cardW * 0.62, (fanWidth - cardW) / Math.max(1, shown.length - 1));

  return (
    <View pointerEvents="none" style={[styles.scene, { width, height }]} testID={testID}>
      {shown.map((kind, index) => {
        const offset = index - middle;
        return (
          <View
            key={`${kind}-${index}`}
            style={[
              styles.card,
              {
                width: cardW,
                height: cardH,
                left: fanWidth / 2 - cardW / 2 + offset * step,
                top: (height - cardH) / 2 + Math.abs(offset) * 5,
                borderRadius: cardW * 0.16,
                backgroundColor: deckCards.tones[kind],
                transform: [{ rotate: `${offset * spread * 0.55}deg` }],
              },
            ]}
          >
            <View
              style={[
                styles.tick,
                { width: cardW * 0.34, height: cardW * 0.34, borderRadius: cardW },
              ]}
            >
              <Svg height={cardW * 0.2} viewBox="0 0 24 24" width={cardW * 0.2}>
                <Path
                  d="M5 12.5l4.5 4.5L19 7.5"
                  fill="none"
                  stroke={deckCards.tones[kind]}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3.6}
                />
              </Svg>
            </View>
          </View>
        );
      })}
      <View
        style={[
          styles.goat,
          { width: goatW, height: goatH, right: 0, top: Math.max(-goatH * 0.12, height - goatH) },
        ]}
      >
        <Image accessibilityElementsHidden source={GOAT_CELEBRATE} style={styles.fill} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    position: 'relative',
  },
  card: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    padding: 5,
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 1, height: 3 },
    elevation: 3,
  },
  tick: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goat: {
    position: 'absolute',
  },
  fill: {
    width: '100%',
    height: '100%',
  },
});
