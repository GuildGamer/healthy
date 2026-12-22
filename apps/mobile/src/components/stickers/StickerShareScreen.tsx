import { stickerDefinitionById, type MatchMetric } from '@product/contract';
import { fontSize, fontWeight, spacing } from '@product/brand';
import type { Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SHARE_COPY } from '@/components/challenges/constants/doing-copy';
import { DeckButton, DeckNavButton } from '@/components/deck';
import type { SharePayload } from '@/components/matches/share-destination';
import { ShareCapture, ShareDestinationSheet, useShareDestinations } from '@/components/share';
import { goBackOrHome } from '@/lib/go-back';
import { type Theme, useThemedStyles } from '@/theme';
import { StickerShareCard } from './StickerShareCard';
import type { StickerLevel } from './types';

interface StickerShareScreenProps {
  stickerId: string;
  level: StickerLevel;
  contestMetric?: MatchMetric;
}

/** Show the group: the sticker poster, then destinations. */
export function StickerShareScreen({ stickerId, level, contestMetric }: StickerShareScreenProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const sticker = stickerDefinitionById(stickerId);
  const [sheetPayload, setSheetPayload] = useState<SharePayload | null>(null);
  const destinations = useShareDestinations({
    buildPayload: () => ({
      caption: sticker ? `${sticker.name} · Beatset` : 'Beatset',
      artifact: { kind: 'image' },
    }),
  });

  async function onSharePress() {
    if (destinations.isBusy) {
      return;
    }

    const payload = await destinations.preparePayload();
    if (!payload) {
      return;
    }

    setSheetPayload(payload);
  }

  if (!sticker) {
    return null;
  }

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.md },
      ]}
      testID="sticker-share-screen"
    >
      <View style={styles.nav}>
        <DeckNavButton
          accessibilityLabel={SHARE_COPY.close}
          glyph="close"
          onPress={() => goBackOrHome('/stickers/earned' as Href)}
          testID="sticker-share-close"
        />
        <Text style={styles.navTitle}>{SHARE_COPY.title}</Text>
        <View style={styles.navSpacer} />
      </View>
      <ShareCapture fitToSlot shotRef={destinations.shotRef}>
        {(corners, size) => (
          <StickerShareCard
            contestMetric={contestMetric}
            corners={corners}
            height={size.height}
            level={level}
            sticker={sticker}
            width={size.width}
          />
        )}
      </ShareCapture>
      <View style={styles.actions}>
        <DeckButton
          disabled={destinations.isBusy}
          glyph="share"
          label={SHARE_COPY.share}
          onPress={() => void onSharePress()}
          testID="sticker-share-send"
        />
      </View>
      {sheetPayload ? (
        <ShareDestinationSheet
          onClose={() => setSheetPayload(null)}
          payload={sheetPayload}
          showCopy={false}
          visible
        />
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    nav: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.lg,
      marginBottom: spacing.md,
    },
    navTitle: {
      flex: 1,
      textAlign: 'center',
      color: theme.colors.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },
    navSpacer: {
      width: 40,
    },
    actions: {
      marginTop: spacing.md,
      paddingHorizontal: spacing.lg,
    },
  });
