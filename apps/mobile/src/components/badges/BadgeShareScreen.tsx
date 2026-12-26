import { badgeDefinitionById, type MatchMetric } from '@product/contract';
import { fontSize, fontWeight, spacing } from '@product/brand';
import { useQuery } from '@tanstack/react-query';
import type { Href } from 'expo-router';
import { useRef, useState, type RefObject } from 'react';
import { PixelRatio, Platform, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SHARE_COPY } from '@/components/challenges/constants/doing-copy';
import { DeckButton, DeckNavButton } from '@/components/deck';
import { ScreenLoader } from '@/components/feedback';
import type { SharePayload } from '@/components/matches/share-destination';
import { ShareCapture, ShareDestinationSheet, useShareDestinations } from '@/components/share';
import { apiClient } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { goBackOrHome } from '@/lib/go-back';
import { SHARE_CAPTURE_OPTIONS, SHARE_EXPORT_WIDTH_PX } from '@/lib/share-export';
import { type Theme, useThemedStyles } from '@/theme';
import { badgeShareContent, type BadgeShareMoment } from './badge-share-content';
import { detailQueryKey } from './constants/book-copy';
import {
  BADGE_SHARE_CHAT_HEIGHT,
  BADGE_SHARE_CHAT_WIDTH,
  BADGE_SHARE_TALL_HEIGHT,
  BADGE_SHARE_TALL_WIDTH,
} from './constants/badge-share';
import { BadgeShareCard } from './BadgeShareCard';
import type { BadgeLevel } from './types';

interface BadgeShareScreenProps {
  badgeId: string;
  level: BadgeLevel;
  moment: BadgeShareMoment;
  contestMetric?: MatchMetric;
}

/** Show the group: the badge image, then destinations. */
export function BadgeShareScreen({ badgeId, level, moment }: BadgeShareScreenProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const badge = badgeDefinitionById(badgeId);
  const { data: session } = useSession();
  const detailQuery = useQuery({
    queryKey: detailQueryKey(badgeId),
    queryFn: () => apiClient.badges.detail({ id: badgeId }),
  });
  const tallRef = useRef<View>(null);
  const chatUriRef = useRef<string | null>(null);
  const tallUriRef = useRef<string | null>(null);
  const [sheetPayload, setSheetPayload] = useState<SharePayload | null>(null);
  const destinations = useShareDestinations({
    buildPayload: () => ({
      caption: badge ? `${badge.name} · Beatset` : 'Beatset',
      artifact: {
        kind: 'image',
        posterUri: chatUriRef.current,
        storyPosterUri: tallUriRef.current,
      },
    }),
  });

  const detailReady = detailQuery.isFetched;
  const content =
    badge && detailReady
      ? badgeShareContent({
          badge,
          sharedLevel: level,
          moment,
          size: 'chat',
          detail: detailQuery.data ?? null,
          ownerName: session?.user.name,
        })
      : null;
  const tallContent =
    badge && detailReady
      ? badgeShareContent({
          badge,
          sharedLevel: level,
          moment,
          size: 'tall',
          detail: detailQuery.data ?? null,
          ownerName: session?.user.name,
        })
      : null;

  async function onSharePress() {
    if (destinations.isBusy || !content) {
      return;
    }

    const chatUri = await captureTwin(destinations.shotRef, BADGE_SHARE_CHAT_HEIGHT);
    if (!chatUri) {
      return;
    }

    chatUriRef.current = chatUri;
    tallUriRef.current = await captureTwin(tallRef, BADGE_SHARE_TALL_HEIGHT);
    const payload = await destinations.preparePayload();
    if (!payload) {
      return;
    }

    setSheetPayload(payload);
  }

  if (!badge) {
    return null;
  }

  if (!detailReady || !content || !tallContent) {
    return <ScreenLoader />;
  }

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.md },
      ]}
      testID="badge-share-screen"
    >
      <View style={styles.nav}>
        <DeckNavButton
          accessibilityLabel={SHARE_COPY.close}
          glyph="close"
          onPress={() => goBackOrHome('/badges' as Href)}
          testID="badge-share-close"
        />
        <Text style={styles.navTitle}>{SHARE_COPY.title}</Text>
        <View style={styles.navSpacer} />
      </View>
      <ShareCapture
        cardHeight={BADGE_SHARE_CHAT_HEIGHT}
        cardWidth={BADGE_SHARE_CHAT_WIDTH}
        fitToSlot
        shotRef={destinations.shotRef}
      >
        {(corners, size) => (
          <BadgeShareCard
            badge={badge}
            content={content}
            corners={corners}
            height={size.height}
            level={level}
            moment={moment}
            size="chat"
            width={size.width}
          />
        )}
      </ShareCapture>
      <View
        accessibilityElementsHidden
        collapsable={false}
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        ref={tallRef}
        style={styles.tallTwin}
      >
        <BadgeShareCard
          badge={badge}
          content={tallContent}
          corners="square"
          height={BADGE_SHARE_TALL_HEIGHT}
          level={level}
          moment={moment}
          size="tall"
          width={BADGE_SHARE_TALL_WIDTH}
        />
      </View>
      <View style={styles.actions}>
        <DeckButton
          disabled={destinations.isBusy}
          glyph="share"
          label={SHARE_COPY.share}
          onPress={() => void onSharePress()}
          testID="badge-share-send"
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

async function captureTwin(
  ref: RefObject<View | null>,
  designHeight: number,
): Promise<string | null> {
  if (!ref.current) {
    return null;
  }

  try {
    return await captureRef(ref, badgeCaptureOptions(designHeight));
  } catch {
    return null;
  }
}

/**
 * Android treats capture width as pixels. iOS treats it as points and ignores a
 * width-only resize, so both sides of the export size are set there.
 */
function badgeCaptureOptions(designHeight: number): {
  format: 'png';
  quality: number;
  result: 'tmpfile';
  width: number;
  height: number;
} {
  const exportHeight = Math.round(
    (SHARE_EXPORT_WIDTH_PX * designHeight) / BADGE_SHARE_CHAT_WIDTH,
  );

  if (Platform.OS === 'ios') {
    const ratio = PixelRatio.get();
    return {
      ...SHARE_CAPTURE_OPTIONS,
      width: SHARE_EXPORT_WIDTH_PX / ratio,
      height: exportHeight / ratio,
    };
  }

  return {
    ...SHARE_CAPTURE_OPTIONS,
    height: exportHeight,
  };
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
    tallTwin: {
      position: 'absolute',
      top: 0,
      left: -BADGE_SHARE_TALL_WIDTH * 4,
      width: BADGE_SHARE_TALL_WIDTH,
      height: BADGE_SHARE_TALL_HEIGHT,
    },
  });
