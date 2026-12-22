import type { StickerShape } from '@product/contract';
import { fontSize, fontWeight, spacing } from '@product/brand';
import { type Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DeckPageNav } from '@/components/deck';
import { goBackOrHome } from '@/lib/go-back';
import { type Theme, useThemedStyles } from '@/theme';
import { BOOK_COPY } from './constants/book-copy';
import { STICKER_CARD_SIZE } from './constants';
import { Sticker } from './Sticker';

const BOOK_HREF = '/stickers' as Href;

/** Hidden and not yet earned: the silhouette, and no rule. */
export function StickerHiddenScreen({ shape }: { shape: StickerShape }) {
  const styles = useThemedStyles(createStyles);

  return (
    <SafeAreaView edges={['top']} style={styles.screen} testID="sticker-hidden-screen">
      <View style={styles.nav}>
        <DeckPageNav onBack={() => goBackOrHome(BOOK_HREF)} title={BOOK_COPY.title} />
      </View>
      <View style={styles.body}>
        <Sticker
          accessibilityLabel={BOOK_COPY.hiddenLabel}
          size={STICKER_CARD_SIZE}
          state="hidden"
          sticker={{ shape, tone: 'amber', art: 'thumb' }}
        />
        <Text style={styles.title}>{BOOK_COPY.hiddenTitle}</Text>
        <Text style={styles.line}>{BOOK_COPY.hiddenBody}</Text>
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
    body: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 32,
      gap: 12,
    },
    title: {
      marginTop: 18,
      color: theme.colors.text,
      fontSize: fontSize.headline,
      fontWeight: fontWeight.semibold,
      letterSpacing: -1,
    },
    line: {
      color: theme.colors.muted,
      fontSize: fontSize.md,
      textAlign: 'center',
    },
  });
