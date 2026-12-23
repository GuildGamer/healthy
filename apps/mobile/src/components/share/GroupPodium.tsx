import type { MatchBoard } from '@product/contract';
import { fontWeight } from '@product/brand';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { WordSticker } from './WordSticker';

const GOAT_CELEBRATE = require('../../../assets/mascot/share/goat-celebrate.webp');
const GOAT_ASPECT = 600 / 595;
/** The top three stand on the podium. */
const PODIUM = 3;

type Standing = MatchBoard['standings'][number];

/**
 * The board as solid pillars: height is the score, the face (or initials) on
 * top, the score inside. A "1st" word sticker sits on the lower part of the
 * winner's pillar, never over a face. When you won, the goat's victory jump
 * stands beside the pillars with a small shadow on their baseline.
 */
export function GroupPodium({
  standings,
  tone,
  ink,
  width,
  height,
  scale,
  testID,
}: {
  standings: Standing[];
  /** The contest's activity tone: the pillars' colour. */
  tone: string;
  ink: { text: string; subtext: string };
  width: number;
  height: number;
  scale: number;
  testID?: string;
}) {
  const top = [...standings].sort((a, b) => a.rank - b.rank).slice(0, PODIUM);
  const best = Math.max(1, ...top.map((row) => row.score));
  const face = 26 * scale;
  const youWon = top[0]?.isYou === true && top[0].score > 0;
  const goatW = youWon ? Math.min(height * 0.95, width * 0.3) : 0;
  const pillarsW = width - goatW;
  const gap = 8 * scale;
  const pillarW = Math.min(56 * scale, (pillarsW - gap * (top.length - 1)) / top.length);
  const maxPillar = height - face - 6 * scale;
  if (top.length < 2 || maxPillar < 28 * scale) {
    return null;
  }

  return (
    <View pointerEvents="none" style={[styles.scene, { width, height }]} testID={testID}>
      <View style={[styles.pillars, { gap, width: pillarsW }]}>
        {top.map((row) => {
          const h = Math.max(maxPillar * 0.28, (maxPillar * row.score) / best);
          return (
            <View key={row.userId} style={[styles.column, { width: pillarW }]}>
              <Avatar face={face} ink={ink} row={row} tone={tone} />
              <View
                style={[
                  styles.pillar,
                  {
                    height: h,
                    marginTop: 4 * scale,
                    borderTopLeftRadius: 8 * scale,
                    borderTopRightRadius: 8 * scale,
                    backgroundColor: tone,
                    opacity: row.rank === 1 ? 1 : 0.78,
                  },
                ]}
              >
                <Text style={[styles.score, { color: '#0B1220', fontSize: 13 * scale }]}>
                  {row.score}
                </Text>
                {row.rank === 1 && h > 52 * scale ? (
                  <View style={[styles.first, { bottom: 4 * scale }]}>
                    <WordSticker size={36 * scale} tilt={-10} word="1st" />
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
      {youWon ? (
        <View style={[styles.goatSpot, { width: goatW }]}>
          <View style={[styles.ground, { width: goatW * 0.36, height: 5 * scale }]} />
          <Image
            accessibilityElementsHidden
            source={GOAT_CELEBRATE}
            style={{ width: goatW, height: goatW / GOAT_ASPECT, marginBottom: 10 * scale }}
          />
        </View>
      ) : null}
    </View>
  );
}

function Avatar({
  row,
  face,
  tone,
  ink,
}: {
  row: Standing;
  face: number;
  tone: string;
  ink: { text: string };
}) {
  if (row.image) {
    return (
      <Image
        accessibilityElementsHidden
        source={{ uri: row.image }}
        style={{
          width: face,
          height: face,
          borderRadius: face / 2,
          borderWidth: 2,
          borderColor: '#FFFFFF',
        }}
      />
    );
  }
  const initials = row.displayName
    .split(/\s+/u)
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <View
      style={[
        styles.initials,
        { width: face, height: face, borderRadius: face / 2, borderColor: tone },
      ]}
    >
      <Text style={[styles.initialsText, { color: ink.text, fontSize: face * 0.38 }]}>
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  pillars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  column: {
    alignItems: 'center',
  },
  pillar: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingTop: 4,
  },
  score: {
    fontWeight: fontWeight.bold,
  },
  first: {
    position: 'absolute',
    alignSelf: 'center',
  },
  initials: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  initialsText: {
    fontWeight: fontWeight.semibold,
  },
  goatSpot: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  ground: {
    position: 'absolute',
    bottom: 0,
    borderRadius: 99,
    backgroundColor: 'rgba(5,7,13,0.3)',
  },
});
