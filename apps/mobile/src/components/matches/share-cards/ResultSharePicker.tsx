import type { MatchBoard } from '@product/client';
import { fontSize, fontWeight, lineHeight, spacing } from '@product/brand';
import { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import {
  BADGE_SHARE_TALL_HEIGHT,
  BADGE_SHARE_TALL_WIDTH,
} from '@/components/badges/constants/badge-share';
import { SHARE_POSTER_HEIGHT, SHARE_POSTER_WIDTH } from '@/components/challenges/share-poster-size';
import { DeckButton, DeckNavButton, DeckSheetMessage } from '@/components/deck';
import { ShareDestinationSheet, useShareDestinations } from '@/components/share';
import { SHARE_CAPTURE_OPTIONS } from '@/lib/share-export';
import { type Theme, useThemedStyles } from '@/theme';
import { RESULT_COPY } from '../match-copy';
import type { SharePayload } from '../share-destination';
import type { ResultShareCard } from './result-share-cards';
import { ResultCard } from './ResultCard';

const CARD_GAP = 14;
/** What shows of the next card, so it is plain there is one. */
const PEEK = 45;
const HINT_ROOM = spacing.md + lineHeight.row;
const CARD_RATIO = SHARE_POSTER_HEIGHT / SHARE_POSTER_WIDTH;

/**
 * Pick which card goes out. It covers the ending rather than replacing it, so
 * closing it leaves you on the step you were reading.
 */
export function ResultSharePicker({
  board,
  cards,
  onClose,
}: {
  board: MatchBoard;
  cards: readonly ResultShareCard[];
  onClose: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [room, setRoom] = useState(0);
  const [index, setIndex] = useState(0);
  const [payload, setPayload] = useState<SharePayload | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const tallRef = useRef<View>(null);
  const storyUri = useRef<string | null>(null);
  const card = cards[index] ?? cards[0];
  const cardWidth = Math.min(width - PEEK * 2, (room - HINT_ROOM) / CARD_RATIO, 420);
  const share = useShareDestinations({
    buildPayload: () => ({
      caption: card?.caption ?? '',
      // A badge goes out as itself; a result can bring someone to the group.
      inviteUrl: card?.kind === 'badge' ? undefined : board.inviteUrl,
      artifact: { kind: 'image', storyPosterUri: storyUri.current },
    }),
  });

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => back.remove();
  }, [onClose]);

  function onRoom(event: LayoutChangeEvent) {
    setRoom(event.nativeEvent.layout.height);
  }

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const next = Math.round(event.nativeEvent.contentOffset.x / (cardWidth + CARD_GAP));
    setIndex(Math.min(Math.max(next, 0), cards.length - 1));
  }

  async function onShare() {
    setHasFailed(false);
    storyUri.current =
      card?.kind === 'badge' && tallRef.current
        ? await captureRef(tallRef, SHARE_CAPTURE_OPTIONS).catch(() => null)
        : null;
    const next = await share.preparePayload();
    if (!next) {
      setHasFailed(true);
      return;
    }

    setPayload(next);
    setIsSheetOpen(true);
  }

  if (!card) {
    return null;
  }

  return (
    <View
      accessibilityViewIsModal
      style={[
        styles.page,
        { paddingTop: insets.top + spacing.sm, paddingBottom: Math.max(insets.bottom, 16) },
      ]}
      testID="match-result-share-picker"
    >
      <View style={styles.nav}>
        <DeckNavButton
          accessibilityLabel={RESULT_COPY.close}
          glyph="close"
          onPress={onClose}
          testID="match-result-share-close"
        />
        <Text accessibilityRole="header" style={styles.title}>
          {RESULT_COPY.shareTitle}
        </Text>
        <View style={styles.navSpacer} />
      </View>
      <View style={styles.middle}>
        <View onLayout={onRoom} style={styles.room} testID="match-result-share-room">
          {room > 0 ? (
            <ScrollView
              contentContainerStyle={[styles.cards, { paddingHorizontal: (width - cardWidth) / 2 }]}
              decelerationRate="fast"
              horizontal
              onScroll={onScroll}
              scrollEnabled={cards.length > 1}
              scrollEventThrottle={32}
              showsHorizontalScrollIndicator={false}
              snapToInterval={cardWidth + CARD_GAP}
              style={styles.scroller}
              testID="match-result-share-cards"
            >
              {cards.map((item, position) => (
                <View
                  accessibilityLabel={RESULT_COPY.cardOf(item.name, position + 1, cards.length)}
                  accessible
                  key={item.key}
                >
                  <ResultCard
                    board={board}
                    card={item}
                    height={cardWidth * CARD_RATIO}
                    width={cardWidth}
                  />
                </View>
              ))}
            </ScrollView>
          ) : null}
          {cards.length > 1 ? <Text style={styles.hint}>{RESULT_COPY.swipeCards}</Text> : null}
        </View>
      </View>
      <View style={styles.actions}>
        {hasFailed ? <DeckSheetMessage message={RESULT_COPY.shareFailed} /> : null}
        <DeckButton
          disabled={share.isBusy}
          glyph="share"
          label={RESULT_COPY.shareCard}
          onPress={() => void onShare()}
          testID="match-result-share-send"
        />
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.twins}
      >
        <View collapsable={false} ref={share.shotRef} style={styles.twin}>
          <ResultCard
            board={board}
            card={card}
            corners="square"
            height={SHARE_POSTER_HEIGHT}
            width={SHARE_POSTER_WIDTH}
          />
        </View>
        {card.kind === 'badge' ? (
          <View collapsable={false} ref={tallRef} style={styles.twin}>
            <ResultCard
              board={board}
              card={card}
              corners="square"
              height={BADGE_SHARE_TALL_HEIGHT}
              shape="tall"
              width={BADGE_SHARE_TALL_WIDTH}
            />
          </View>
        ) : null}
      </View>
      {payload ? (
        <ShareDestinationSheet
          onClose={() => setIsSheetOpen(false)}
          payload={payload}
          testID="match-result-share-sheet"
          title={RESULT_COPY.shareResult}
          visible={isSheetOpen}
        />
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    page: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: theme.colors.background,
    },
    nav: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
    },
    title: {
      color: theme.colors.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },
    navSpacer: {
      width: 40,
    },
    middle: {
      flex: 1,
      minHeight: 0,
      justifyContent: 'center',
      paddingVertical: spacing.md,
    },
    room: {
      flex: 1,
      minHeight: 0,
      justifyContent: 'center',
    },
    scroller: {
      flexGrow: 0,
    },
    cards: {
      alignItems: 'center',
      gap: CARD_GAP,
    },
    hint: {
      color: theme.colors.muted,
      fontSize: fontSize.row,
      lineHeight: lineHeight.row,
      marginTop: spacing.md,
      textAlign: 'center',
    },
    actions: {
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
    },
    /** Drawn off the page to be captured; `opacity: 0` would capture blank. */
    twins: {
      position: 'absolute',
      top: 0,
      left: -SHARE_POSTER_WIDTH * 4,
    },
    twin: {
      alignSelf: 'flex-start',
    },
  });
