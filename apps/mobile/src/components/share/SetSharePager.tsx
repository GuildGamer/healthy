import { spacing } from '@product/brand';
import { type ReactNode, type RefObject, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Reanimated from 'react-native-reanimated';
import { useCountUp, usePop } from '@/components/celebration';
import {
  ActivityCard,
  type ActivityCardContent,
  activityCardContent,
  type ActivityCardKind,
  openingColours,
} from '@/components/challenges/activity-cards';
import { SHARE_COPY } from '@/components/challenges/constants/doing-copy';
import { GymPhotoShareCard } from '@/components/challenges/GymPhotoShareCard';
import { SHARE_POSTER_HEIGHT, SHARE_POSTER_WIDTH } from '@/components/challenges/share-poster-size';
import { posterHeroNumber } from '@/components/challenges/success-poster-hero';
import type { SharePoster } from '@/components/challenges/types/share-poster';
import { DeckButton } from '@/components/deck';
import type { ShareDestinationId, SharePayload } from '@/components/matches/share-destination';
import { type ShareRoutePoint, shareableRoute } from '@/lib/share-route-path';
import {
  isCardPage,
  type SetSharePage,
  SHARE_CARD_GAP,
  SHARE_COLOURS_GAP,
  SHARE_COLOURS_HEIGHT,
  SHARE_NAMES_GAP,
  sharePagerLayout,
  sharePages,
  swatchFadeRange,
} from './set-share-layout';
import { ShareCardSwatches } from './ShareCardSwatches';
import { ShareDestinationSheet } from './ShareDestinationSheet';
import { SharePage } from './SharePage';
import { SharePageNames } from './SharePageNames';
import { ShareSentPill } from './ShareSentPill';
import type { SetShareClipMedia } from './types/set-share-clip-media';
import { useShareDestinations } from './useShareDestinations';

export type { SetSharePage } from './set-share-layout';
export type { SetShareClipMedia } from './types/set-share-clip-media';

/** Neighbours step back so one card is plainly in front. */
const SIDE_OPACITY = 0.55;

/** One set with whatever came with it, or cards already worded for something bigger. */
type ShareSubject =
  | {
      poster: SharePoster;
      /** The best before this set, when this set beat it. */
      previousBest?: number | null;
      content?: undefined;
    }
  | { content: ActivityCardContent; poster?: undefined; previousBest?: undefined };

type SetSharePagerProps = ShareSubject & {
  clip?: SetShareClipMedia | null;
  isClipLoading?: boolean;
  /** Override the default video player (e.g. ProofClipHero on finish). */
  renderVideo?: (clip: SetShareClipMedia) => ReactNode;
  /** Gym selfie from this finish. Ignored when a clip exists. */
  photoUri?: string | null;
  /** The whole walk. Its ends are taken off before anything is drawn. */
  routePoints?: readonly ShareRoutePoint[];
  /** "4 days running", for the selfie. */
  runLine?: string | null;
  /** Just finished: the number counts up on the ticket. */
  isFresh?: boolean;
  caption: string;
  inviteUrl?: string | null;
  destinationsDisabled?: boolean;
  showChallenge?: boolean;
  showCopy?: boolean;
  onChallenge?: () => void;
  onCopied?: () => void;
  onShared?: (id: ShareDestinationId) => void;
  /** Errors / notes above the Share button. */
  messages?: ReactNode;
  /** Board switch, status lines and ways out under Share. */
  footer?: ReactNode;
};

/**
 * Pick what goes out for a set, or for a whole day: swipe, or tap a name, then pick a colour.
 * One Share button opens the destination sheet for the page in front. Each
 * card keeps its own colour. A clip or a gym selfie comes first when there is
 * one; the ticket always leads the cards.
 *
 * Pages are laid out at their real size (no transform scale). The square twin
 * that gets captured sits outside the row at design size for sharp exports.
 */
export function SetSharePager({
  clip = null,
  isClipLoading = false,
  renderVideo,
  poster,
  previousBest = null,
  content: worded,
  photoUri,
  routePoints,
  runLine = null,
  isFresh = false,
  caption,
  inviteUrl = null,
  destinationsDisabled = false,
  showChallenge = false,
  showCopy = false,
  onChallenge,
  onCopied,
  onShared,
  messages,
  footer,
}: SetSharePagerProps) {
  const { width: windowWidth } = useWindowDimensions();
  const photoShotRef = useRef<View>(null);
  const cardShotRef = useRef<View>(null);
  const scrollRef = useRef<ScrollView>(null);
  const [scrollOffset] = useState(() => new Animated.Value(0));
  /** The page a tap is on its way to, so names do not flicker past the ones between. */
  const headingTo = useRef<number | null>(null);
  const offeredPhotoUri = clip || isClipLoading || !poster ? null : (photoUri ?? null);
  const pages = sharePages({ hasClip: clip !== null, hasPhoto: offeredPhotoUri !== null });
  const [index, setIndex] = useState(0);
  const page: SetSharePage = pages[index] ?? 'ticket';
  const [roomHeight, setRoomHeight] = useState(0);
  const [sheetPayload, setSheetPayload] = useState<SharePayload | null>(null);
  const content = worded ?? activityCardContent(poster, previousBest);
  const [picked, setPicked] = useState<Partial<Record<ActivityCardKind, number>>>({});
  const colours = { ...openingColours(content.moment), ...picked };
  const [route] = useState(() => shareableRoute(routePoints ?? []));
  const shownValue = useShownValue(poster, content, isFresh && pages[0] === 'ticket');
  const entrance = usePop(isFresh ? 1 : 0);

  const layout = sharePagerLayout({ windowWidth, roomHeight, hasClip: clip !== null });
  const step = layout.card.width + SHARE_CARD_GAP;
  const firstCardIndex = pages.indexOf('ticket');
  const cardKind = isCardPage(page) ? page : 'ticket';
  const isOnCard = isCardPage(page);

  const destinations = useShareDestinations({
    buildPayload: () => ({
      caption,
      inviteUrl,
      artifact:
        page === 'video' && clip
          ? {
              kind: 'video' as const,
              clipUri: clip.shareUri,
              socialClipUri: clip.socialShareUri ?? null,
            }
          : { kind: 'image' as const },
    }),
    getShotRef: () => (page === 'photo' ? photoShotRef : cardShotRef) as RefObject<View | null>,
    onChallenge,
    onCopied,
  });

  function onRoomLayout(event: LayoutChangeEvent) {
    setRoomHeight(event.nativeEvent.layout.height);
  }

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const { x } = event.nativeEvent.contentOffset;
    scrollOffset.setValue(x);
    const nearest = Math.min(Math.max(Math.round(x / step), 0), pages.length - 1);
    if (headingTo.current !== null && headingTo.current !== nearest) {
      return;
    }
    headingTo.current = null;
    setIndex(nearest);
  }

  function goTo(next: SetSharePage) {
    const nextIndex = pages.indexOf(next);
    headingTo.current = nextIndex;
    setIndex(nextIndex);
    scrollRef.current?.scrollTo({ x: nextIndex * step, animated: true });
  }

  async function onSharePress() {
    if (destinationsDisabled || destinations.isBusy) {
      return;
    }
    const payload = await destinations.preparePayload();
    if (payload) {
      setSheetPayload(payload);
    }
  }

  return (
    <View style={styles.root} testID="share-pager">
      <View onLayout={onRoomLayout} style={styles.room} testID="share-pager-room">
        {isClipLoading ? (
          <ActivityIndicator style={styles.loading} />
        ) : (
          <>
            <Reanimated.View style={entrance}>
              <ScrollView
                contentContainerStyle={{
                  alignItems: 'center',
                  gap: SHARE_CARD_GAP,
                  height: layout.stageHeight,
                  paddingHorizontal: (windowWidth - layout.card.width) / 2,
                }}
                decelerationRate="fast"
                horizontal
                onScroll={onScroll}
                onScrollBeginDrag={() => {
                  headingTo.current = null;
                }}
                ref={scrollRef}
                scrollEventThrottle={16}
                showsHorizontalScrollIndicator={false}
                snapToInterval={step}
                style={styles.scroller}
                testID="share-pager-list"
              >
                {pages.map((item, position) => (
                  <Animated.View
                    key={item}
                    style={{
                      width: layout.card.width,
                      alignItems: 'center',
                      opacity: scrollOffset.interpolate({
                        inputRange: [position - 1, position, position + 1].map((at) => at * step),
                        outputRange: [SIDE_OPACITY, 1, SIDE_OPACITY],
                        extrapolate: 'clamp',
                      }),
                    }}
                  >
                    <Pressable
                      accessible={false}
                      disabled={position === index || item === 'video'}
                      onPress={() => goTo(item)}
                    >
                      <SharePage
                        clip={clip}
                        colourIndex={isCardPage(item) ? colours[item] : 0}
                        content={content}
                        layout={layout}
                        page={item}
                        photoUri={offeredPhotoUri}
                        poster={poster}
                        renderVideo={renderVideo}
                        routePoints={route}
                        runLine={runLine}
                        shownValue={shownValue}
                      />
                    </Pressable>
                  </Animated.View>
                ))}
              </ScrollView>
            </Reanimated.View>
            <View style={styles.names}>
              <SharePageNames active={page} onSelect={goTo} pages={pages} />
            </View>
            <Animated.View
              accessibilityElementsHidden={!isOnCard}
              importantForAccessibility={isOnCard ? 'auto' : 'no-hide-descendants'}
              pointerEvents={isOnCard ? 'auto' : 'none'}
              style={[
                styles.colours,
                {
                  opacity:
                    firstCardIndex === 0
                      ? 1
                      : scrollOffset.interpolate({
                          inputRange: swatchFadeRange(firstCardIndex, step),
                          outputRange: [0, 1],
                          extrapolate: 'clamp',
                        }),
                },
              ]}
              testID="share-colour-row"
            >
              <ShareCardSwatches
                kind={cardKind}
                onSelect={(colour) => setPicked((current) => ({ ...current, [cardKind]: colour }))}
                selected={colours[cardKind]}
              />
            </Animated.View>
          </>
        )}
      </View>
      {poster && offeredPhotoUri ? (
        <CaptureTwin shotRef={photoShotRef} testID="gym-photo-share-capture-host">
          <GymPhotoShareCard
            corners="square"
            photoUri={offeredPhotoUri}
            poster={poster}
            runLine={runLine}
            testID="gym-photo-share-card-capture"
          />
        </CaptureTwin>
      ) : null}
      <CaptureTwin shotRef={cardShotRef} testID="share-card-capture-host">
        <ActivityCard
          colourIndex={colours[cardKind]}
          content={content}
          corners="square"
          height={SHARE_POSTER_HEIGHT}
          kind={cardKind}
          routePoints={route}
          testID="share-card-capture"
          width={SHARE_POSTER_WIDTH}
        />
      </CaptureTwin>
      <View style={styles.actions}>
        {messages}
        <DeckButton
          disabled={destinationsDisabled || destinations.isBusy}
          glyph="share"
          label={SHARE_COPY.share}
          onPress={() => void onSharePress()}
          testID="set-share-open"
        />
        <ShareSentPill visible={destinations.showSentPill} />
        {footer}
      </View>
      {sheetPayload ? (
        <ShareDestinationSheet
          onChallenge={onChallenge}
          onClose={() => setSheetPayload(null)}
          onShared={(id) => {
            onShared?.(id);
            if (id === 'copy') {
              onCopied?.();
            }
          }}
          payload={sheetPayload}
          showChallenge={showChallenge}
          showCopy={showCopy}
          visible
        />
      ) : null}
    </View>
  );
}

/** Drawn off the screen to be captured; an unsized or hidden host captures blank. */
function CaptureTwin({
  shotRef,
  children,
  testID,
}: {
  shotRef: RefObject<View | null>;
  children: ReactNode;
  testID: string;
}) {
  return (
    <View
      accessibilityElementsHidden
      collapsable={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      ref={shotRef}
      style={styles.twin}
      testID={testID}
    >
      {children}
    </View>
  );
}

/** The number on its way up right after a set. The picture that is sent never moves. */
function useShownValue(
  poster: SharePoster | undefined,
  content: ActivityCardContent,
  isCounting: boolean,
) {
  const target = isCounting && poster ? posterHeroNumber(poster) : null;
  const counted = useCountUp({ to: target ?? 0, active: target !== null, withHaptics: true });
  return !poster || target === null || counted === target
    ? content.value
    : activityCardContent({ ...poster, value: String(counted) }).value;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    minHeight: 0,
  },
  room: {
    flex: 1,
    minHeight: 0,
  },
  loading: {
    flex: 1,
  },
  scroller: {
    flexGrow: 0,
  },
  names: {
    marginTop: SHARE_NAMES_GAP,
  },
  colours: {
    height: SHARE_COLOURS_HEIGHT,
    marginTop: SHARE_COLOURS_GAP,
  },
  twin: {
    position: 'absolute',
    top: 0,
    left: -SHARE_POSTER_WIDTH * 4,
    width: SHARE_POSTER_WIDTH,
    height: SHARE_POSTER_HEIGHT,
  },
  actions: {
    gap: spacing.md,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
});
