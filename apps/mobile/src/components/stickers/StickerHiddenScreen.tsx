import type { StickerShape } from '@product/contract';
import { fontSize, fontWeight, spacing } from '@product/brand';
import { type Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DeckCardFrame, DeckEyebrow, DeckPageNav } from '@/components/deck';
import { goBackOrHome } from '@/lib/go-back';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { BOOK_COPY } from './constants/book-copy';
import { STICKER_CARD_SIZE } from './constants';
import { Sticker } from './Sticker';

const BOOK_HREF = '/stickers' as Href;
/** Padding 40 + eyebrow, the gap under the sticker, the name and one line. */
const CARD_HEIGHT = 236;
const STICKER_TILT = '8deg';

/**
 * Hidden and not yet earned: the same card as a detail page, with the
 * silhouette on its corner, no rule and no action.
 */
export function StickerHiddenScreen({ shape }: { shape: StickerShape }) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <SafeAreaView edges={['top']} style={styles.screen} testID="sticker-hidden-screen">
      <View style={styles.nav}>
        <DeckPageNav onBack={() => goBackOrHome(BOOK_HREF)} title={BOOK_COPY.title} />
      </View>
      <View style={styles.content}>
        <View style={styles.wrap}>
          <DeckCardFrame
            fill={theme.deckCards.night}
            height={CARD_HEIGHT}
            railColor={theme.deckCards.hasToneRail ? theme.deckCards.streakTone : null}
            testID="sticker-hidden-card"
          >
            <DeckEyebrow label={BOOK_COPY.hidden} labelColor={theme.deckCards.streakTone} />
            <Text style={styles.name}>{BOOK_COPY.hiddenTitle}</Text>
            <Text style={styles.line}>{BOOK_COPY.hiddenBody}</Text>
          </DeckCardFrame>
          <View pointerEvents="none" style={styles.sticker}>
            <Sticker
              accessibilityLabel={BOOK_COPY.hiddenLabel}
              size={STICKER_CARD_SIZE}
              state="hidden"
              sticker={{ shape, tone: 'amber', art: 'thumb' }}
            />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    nav: {
      paddingHorizontal: 20,
      paddingTop: spacing.sm,
    },
    content: {
      paddingHorizontal: 16,
    },
    wrap: {
      marginTop: 28,
    },
    name: {
      marginTop: 62,
      color: theme.deckCards.text,
      fontSize: fontSize.headline,
      fontWeight: fontWeight.semibold,
      letterSpacing: -1,
      lineHeight: 36,
    },
    line: {
      marginTop: 4,
      color: theme.deckCards.subtext,
      fontSize: fontSize.md,
      lineHeight: 22,
    },
    sticker: {
      position: 'absolute',
      right: -8,
      top: -18,
      transform: [{ rotate: STICKER_TILT }],
    },
  });
