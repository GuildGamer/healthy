import { badgeDefinitionById, type BadgeDefinition, type MatchMetric } from '@product/contract';
import { spacing } from '@product/brand';
import { useQuery } from '@tanstack/react-query';
import type { Href } from 'expo-router';
import { useRef, useState, type RefObject } from 'react';
import { PixelRatio, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SHARE_COPY } from '@/components/challenges/constants/doing-copy';
import { DeckButton, DeckNavButton } from '@/components/deck';
import { Loader } from '@/components/feedback';
import type { SharePayload } from '@/components/matches/share-destination';
import { ShareDestinationSheet, useShareDestinations } from '@/components/share';
import { apiClient } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { goBackOrHome } from '@/lib/go-back';
import { SHARE_CAPTURE_OPTIONS, SHARE_EXPORT_WIDTH_PX } from '@/lib/share-export';
import { badgeShareContent, type BadgeShareContent, type BadgeShareMoment } from './badge-share-content';
import { detailQueryKey } from './constants/book-copy';
import {
  BADGE_SHARE_CARD_PAGE,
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

/** The badge image fills the phone. Share stays on that screen. */
export function BadgeShareScreen({ badgeId, level, moment }: BadgeShareScreenProps) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const badge = badgeDefinitionById(badgeId);
  const { data: session } = useSession();
  const detailQuery = useQuery({
    queryKey: detailQueryKey(badgeId),
    queryFn: () => apiClient.badges.detail({ id: badgeId }),
  });
  const chatRef = useRef<View>(null);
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

    const chatUri = await captureTwin(chatRef, BADGE_SHARE_CHAT_HEIGHT);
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
    return (
      <ShareHold
        colour={BADGE_SHARE_CARD_PAGE}
        onClose={() => goBackOrHome('/badges' as Href)}
        top={insets.top + spacing.sm}
      />
    );
  }

  if (!detailReady || !content || !tallContent) {
    return (
      <ShareHold
        colour={shareHoldColour(moment, badge, level)}
        loading
        onClose={() => goBackOrHome('/badges' as Href)}
        top={insets.top + spacing.sm}
      />
    );
  }

  const pageColour = sharePageColour(moment, tallContent);

  return (
    <View style={[styles.screen, { backgroundColor: pageColour }]} testID="badge-share-screen">
      <View style={moment === 'card' ? { marginTop: insets.top + spacing.sm + 40 } : null}>
        <BadgeShareCard
          badge={badge}
          content={tallContent}
          corners="square"
          height={window.height}
          level={level}
          moment={moment}
          size="tall"
          width={window.width}
        />
      </View>
      <View style={[styles.close, { top: insets.top + spacing.sm }]}>
        <DeckNavButton
          accessibilityLabel={SHARE_COPY.close}
          glyph="close"
          onPress={() => goBackOrHome('/badges' as Href)}
          overCamera
          testID="badge-share-close"
        />
      </View>
      <View
        accessibilityElementsHidden
        collapsable={false}
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        ref={chatRef}
        style={styles.chatTwin}
      >
        <BadgeShareCard
          badge={badge}
          content={content}
          corners="square"
          height={BADGE_SHARE_CHAT_HEIGHT}
          level={level}
          moment={moment}
          size="chat"
          width={BADGE_SHARE_CHAT_WIDTH}
        />
      </View>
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
      <View style={[styles.actions, { paddingBottom: insets.bottom + spacing.md }]}>
        <DeckButton
          disabled={destinations.isBusy}
          glyph="share"
          label={SHARE_COPY.share}
          onPress={() => void onSharePress()}
          testID="badge-share-send"
          variant={moment === 'card' ? 'cameraSolid' : 'primary'}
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

function sharePageColour(moment: BadgeShareMoment, content: BadgeShareContent): string {
  return moment === 'unlock' ? content.unlock.background : BADGE_SHARE_CARD_PAGE;
}

function shareHoldColour(
  moment: BadgeShareMoment,
  badge: BadgeDefinition,
  level: BadgeLevel,
): string {
  if (moment === 'card') {
    return BADGE_SHARE_CARD_PAGE;
  }

  return badgeShareContent({
    badge,
    sharedLevel: level,
    moment,
    size: 'tall',
    detail: null,
    ownerName: null,
  }).unlock.background;
}

function ShareHold({
  colour,
  loading = false,
  onClose,
  top,
}: {
  colour: string;
  loading?: boolean;
  onClose: () => void;
  top: number;
}) {
  return (
    <View
      style={[styles.screen, styles.hold, { backgroundColor: colour }]}
      testID="badge-share-screen"
    >
      {loading ? <Loader /> : null}
      <View style={[styles.close, { top }]}>
        <DeckNavButton
          accessibilityLabel={SHARE_COPY.close}
          glyph="close"
          onPress={onClose}
          overCamera
          testID="badge-share-close"
        />
      </View>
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  hold: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  close: {
    position: 'absolute',
    left: spacing.lg,
    zIndex: 2,
  },
  actions: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: 0,
  },
  chatTwin: {
    position: 'absolute',
    top: 0,
    left: -BADGE_SHARE_CHAT_WIDTH * 4,
    width: BADGE_SHARE_CHAT_WIDTH,
    height: BADGE_SHARE_CHAT_HEIGHT,
  },
  tallTwin: {
    position: 'absolute',
    top: 0,
    left: -BADGE_SHARE_TALL_WIDTH * 4,
    width: BADGE_SHARE_TALL_WIDTH,
    height: BADGE_SHARE_TALL_HEIGHT,
  },
});
