import type { BadgeBookEntry, BadgesBookOutput } from '@product/contract';
import { fontWeight } from '@product/brand';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeckNoteCard } from '@/components/deck';
import { Loader } from '@/components/feedback';
import { Glyph } from '@/components/icons';
import { apiClient } from '@/lib/api';
import { goBackOrHome } from '@/lib/go-back';
import { playTapHaptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import {
  BOOK_COPY,
  BOOK_QUERY_KEY,
  MATCHES_QUERY_KEY,
  detailQueryKey,
} from './constants/book-copy';
import {
  BADGE_SHEET_BUTTON,
  BADGE_SHEET_CLOSE,
  BADGE_SHEET_DAY,
  BADGE_SHEET_FOOT,
  BADGE_SHEET_NAME_HEIGHT,
  BADGE_SHEET_SIDE,
  BADGE_SHEET_SIZE,
} from './constants';
import { detailContent, type DetailContent } from './detail-content';
import { startSetHref } from './start-set-href';
import { BadgeSheetButton } from './BadgeSheetButton';
import { BadgeSheetRow } from './BadgeSheetRow';
import { bookSections, sheetBadgeIds } from './book-content';
import { currentMonthKey, daysLeftInMonth } from './badge-format';
import { useBadgeSheetSwipe } from './useBadgeSheetSwipe';

/** Past this many characters a headline no longer fits one line. */
const LONG_HEADLINE = 26;

const BOOK_HREF = '/badges' as Href;
const TEXT_BLOCK_HEIGHT = 168;

/**
 * The badge sheet. It rises over the collection and you swipe sideways
 * through every badge you can open, earned or not. Hidden badges you have
 * not found stay out of the swipe.
 */
export function BadgeDetailScreen({ badgeId }: { badgeId: string }) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { height: windowHeight, fontScale } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const router = useRouter();
  const queryClient = useQueryClient();
  const bookQuery = useQuery({
    queryKey: BOOK_QUERY_KEY,
    queryFn: () => apiClient.badges.book(),
  });
  const entries = useMemo(() => sheetEntries(bookQuery.data, badgeId), [badgeId, bookQuery.data]);
  const startIndex = Math.max(
    0,
    entries.findIndex((entry) => entry.badge.id === badgeId),
  );
  const badgeSize = badgeSizeFor(windowHeight, insets.bottom, fontScale);
  const swipe = useBadgeSheetSwipe({
    badgeSize,
    count: Math.max(entries.length, 1),
    startIndex,
    reduceMotion,
  });
  const centred = entries[swipe.index] ?? entries[0];
  const centredId = centred?.badge.id ?? badgeId;
  const detailQuery = useQuery({
    queryKey: detailQueryKey(centredId),
    queryFn: () => apiClient.badges.detail({ id: centredId }),
  });
  const content = detailQuery.data ? detailContent(detailQuery.data) : null;
  const pinned = (bookQuery.data?.pinnedBadgeId ?? null) === centredId;
  const sheetBackground =
    theme.scheme === 'light' ? BADGE_SHEET_DAY.background : theme.colors.background;
  const finished = Boolean(content?.earned && !content.nextOpen);

  useEffect(() => {
    const ids = [entries[swipe.index - 1]?.badge.id, centredId, entries[swipe.index + 1]?.badge.id];
    for (const id of ids) {
      if (!id) {
        continue;
      }

      void queryClient.prefetchQuery({
        queryKey: detailQueryKey(id),
        queryFn: () => apiClient.badges.detail({ id }),
      });
    }
  }, [centredId, entries, queryClient, swipe.index]);

  async function onPin() {
    void playTapHaptic();
    await apiClient.badges.pin({ badgeId: pinned ? null : centredId });
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: BOOK_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: MATCHES_QUERY_KEY }),
    ]);
  }

  async function onStart() {
    router.push(await startSetHref(detailQuery.data?.badge.metric ?? null));
  }

  function onShare() {
    if (!detailQuery.data || !content) {
      return;
    }

    router.push({
      pathname: '/badges/share',
      params: {
        badgeId: centredId,
        level: String(detailQuery.data.level),
        ...(content.contestMetric ? { contestMetric: content.contestMetric } : {}),
      },
    } as unknown as Href);
  }

  return (
    <GestureHandlerRootView
      style={[styles.screen, { backgroundColor: sheetBackground }]}
      testID="badge-detail-screen"
    >
      <View style={styles.nav}>
        <Pressable
          accessibilityLabel={BOOK_COPY.closeSheet}
          accessibilityRole="button"
          onPress={() => goBackOrHome(BOOK_HREF)}
          style={[
            styles.close,
            {
              backgroundColor:
                theme.scheme === 'light' ? BADGE_SHEET_DAY.raised : theme.colors.surfaceRaised,
            },
          ]}
          testID="badge-sheet-close"
        >
          <Glyph color={theme.colors.text} name="chevronDown" size={22} strokeWidth={2.2} />
        </Pressable>
      </View>
      {/* Drag anywhere above the buttons, not only on the badge. */}
      <GestureDetector gesture={swipe.gesture}>
        <View collapsable={false} onLayout={swipe.onLayout} style={styles.dragArea}>
          {bookQuery.isPending && entries.length === 0 ? (
            <View style={styles.loading}>
              <Loader />
            </View>
          ) : (
            <BadgeSheetRow
              accessibilityLabel={sheetLabel(centred, content, swipe.index, entries.length)}
              drawCentre={swipe.drawCentre}
              entries={entries}
              finished={finished}
              index={swipe.index}
              offset={swipe.offset}
              onDecrement={() => swipe.goTo(swipe.index - 1)}
              onIncrement={() => swipe.goTo(swipe.index + 1)}
              ratio={content?.ratio ?? null}
              reduceMotion={reduceMotion}
              size={badgeSize}
            />
          )}
          <View
            style={[styles.textBlock, { minHeight: TEXT_BLOCK_HEIGHT }]}
            testID={`badge-detail-page-${centredId}`}
          >
            {detailQuery.isPending ? (
              <View style={styles.loading} testID="badge-detail-loading">
                <Loader />
              </View>
            ) : !detailQuery.data || !content ? (
              <View testID="badge-detail-missing">
                <DeckNoteCard
                  action={{
                    label: BOOK_COPY.tryAgain,
                    onPress: () => void detailQuery.refetch(),
                    testID: 'badge-detail-retry',
                  }}
                  body={BOOK_COPY.loadFailedBody}
                  glyph="offline"
                  title={BOOK_COPY.detailFailedTitle}
                />
              </View>
            ) : (
              <BadgeSheetCopy content={content} fontScale={fontScale} />
            )}
          </View>
          <View style={styles.footSpacer} />
        </View>
      </GestureDetector>
      {content && !detailQuery.isPending ? (
        <BadgeSheetActions
          content={content}
          onPin={() => void onPin()}
          onShare={onShare}
          onStart={() => void onStart()}
          pinned={pinned}
        />
      ) : (
        <View style={{ height: BADGE_SHEET_BUTTON * 2 + 10 }} />
      )}
      <View style={{ height: Math.max(insets.bottom, BADGE_SHEET_FOOT) }} />
    </GestureHandlerRootView>
  );
}

function BadgeSheetCopy({ content, fontScale }: { content: DetailContent; fontScale: number }) {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  const muted = theme.scheme === 'light' ? BADGE_SHEET_DAY.muted : theme.colors.muted;
  const pillFill = theme.scheme === 'light' ? BADGE_SHEET_DAY.raised : theme.colors.surfaceRaised;
  const wrapHeadline = fontScale > 1.15;
  // A whole task sentence wraps at a smaller size; shrinking one line would cut it off.
  const isSentence = content.headline.length > LONG_HEADLINE;

  return (
    <View style={styles.copy}>
      <Text style={[styles.name, { color: muted }]}>{content.showName ? content.name : ''}</Text>
      <Text
        adjustsFontSizeToFit={!wrapHeadline && !isSentence}
        minimumFontScale={0.8}
        numberOfLines={isSentence ? 3 : wrapHeadline ? 2 : 1}
        style={[styles.headline, isSentence && styles.sentence]}
      >
        {content.headline}
      </Text>
      <Text style={[styles.support, { color: muted }]}>{content.support}</Text>
      {content.pill ? (
        <View style={[styles.pill, { backgroundColor: pillFill }]}>
          <Text style={styles.pillText}>{content.pill}</Text>
        </View>
      ) : (
        <View style={styles.pillSlot} />
      )}
    </View>
  );
}

function BadgeSheetActions({
  content,
  pinned,
  onStart,
  onPin,
  onShare,
}: {
  content: DetailContent;
  pinned: boolean;
  onStart: () => void;
  onPin: () => void;
  onShare: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const pinLabel = pinned ? BOOK_COPY.pinnedOnName : BOOK_COPY.pin;
  const pinHint = pinned ? BOOK_COPY.pinnedOnNameHint : BOOK_COPY.pin;

  if (content.gone) {
    return null;
  }

  if (content.earned && content.nextOpen && content.nextMetal) {
    return (
      <View style={styles.actions}>
        <BadgeSheetButton
          label={BOOK_COPY.goFor(content.nextMetal)}
          onPress={onStart}
          testID="badge-detail-primary"
          tone="primary"
        />
        <View style={styles.pair}>
          <BadgeSheetButton
            accessibilityLabel={pinHint}
            fill
            label={pinLabel}
            onPress={onPin}
            testID="badge-detail-pin"
            tone="quiet"
          />
          <BadgeSheetButton
            fill
            label={BOOK_COPY.showTheGroup}
            onPress={onShare}
            testID="badge-detail-share"
            tone="quiet"
          />
        </View>
      </View>
    );
  }

  if (content.earned) {
    return (
      <View style={styles.actions}>
        <BadgeSheetButton
          accessibilityLabel={pinHint}
          label={pinLabel}
          onPress={onPin}
          testID="badge-detail-pin"
          tone="primary"
        />
        <BadgeSheetButton
          glyph="share"
          label={BOOK_COPY.showTheGroup}
          onPress={onShare}
          testID="badge-detail-primary"
          tone="quiet"
        />
      </View>
    );
  }

  return (
    <View style={styles.actions}>
      <BadgeSheetButton
        label={BOOK_COPY.startASet}
        onPress={onStart}
        testID="badge-detail-primary"
        tone="primary"
      />
    </View>
  );
}

function sheetEntries(book: BadgesBookOutput | undefined, badgeId: string): BadgeBookEntry[] {
  if (!book) {
    return [];
  }

  const ids = sheetBadgeIds(bookSections(book, currentMonthKey(), daysLeftInMonth()));
  const byId = new Map<string, BadgeBookEntry>();
  for (const slot of book.slots) {
    if (!slot.hidden) {
      byId.set(slot.badge.id, slot);
    }
  }

  const ordered = ids.flatMap((id) => {
    const entry = byId.get(id);
    return entry ? [entry] : [];
  });

  if (ordered.some((entry) => entry.badge.id === badgeId)) {
    return ordered;
  }

  const fallback = byId.get(badgeId);
  return fallback ? [fallback] : ordered;
}

function sheetLabel(
  entry: BadgeBookEntry | undefined,
  content: DetailContent | null,
  index: number,
  total: number,
): string {
  if (!entry) {
    return BOOK_COPY.title;
  }

  const metal =
    entry.level === 3
      ? 'gold'
      : entry.level === 2
        ? 'silver'
        : entry.level === 1
          ? 'bronze'
          : 'not yet';
  const climb =
    content?.remaining != null && content.nextMetal
      ? `, ${content.remaining} more for ${content.nextMetal}`
      : '';
  return `${entry.badge.name}, ${metal}${climb}, ${index + 1} of ${total}`;
}

function badgeSizeFor(windowHeight: number, bottomInset: number, fontScale: number): number {
  const reserved =
    56 +
    TEXT_BLOCK_HEIGHT +
    BADGE_SHEET_BUTTON * 2 +
    10 +
    Math.max(bottomInset, BADGE_SHEET_FOOT) +
    24;
  const available = windowHeight * 0.94 - reserved;
  const fitted = available * (100 / 106);
  const scaled = fontScale > 1.2 ? fitted * 0.86 : fitted;
  return Math.round(Math.min(BADGE_SHEET_SIZE, Math.max(168, scaled)));
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
    },
    nav: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      paddingHorizontal: 16,
      paddingTop: 12,
    },
    close: {
      width: BADGE_SHEET_CLOSE,
      height: BADGE_SHEET_CLOSE,
      borderRadius: BADGE_SHEET_CLOSE / 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    loading: {
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 48,
    },
    textBlock: {
      paddingHorizontal: BADGE_SHEET_SIDE,
      paddingTop: 18,
    },
    dragArea: {
      flex: 1,
    },
    footSpacer: {
      flex: 1,
    },
    copy: {
      alignItems: 'center',
    },
    name: {
      height: BADGE_SHEET_NAME_HEIGHT,
      fontSize: 15,
      lineHeight: 20,
      fontWeight: fontWeight.semibold,
      textAlign: 'center',
    },
    headline: {
      marginTop: 6,
      color: theme.colors.text,
      fontSize: 30,
      lineHeight: 34,
      fontWeight: fontWeight.semibold,
      letterSpacing: -0.9,
      textAlign: 'center',
    },
    sentence: {
      fontSize: 26,
      lineHeight: 32,
      letterSpacing: -0.7,
      paddingHorizontal: BADGE_SHEET_SIDE,
    },
    support: {
      marginTop: 8,
      fontSize: 16,
      lineHeight: 22,
      textAlign: 'center',
    },
    pill: {
      marginTop: 16,
      height: 30,
      paddingHorizontal: 14,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pillText: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: fontWeight.semibold,
    },
    pillSlot: {
      marginTop: 16,
      height: 30,
    },
    actions: {
      paddingHorizontal: BADGE_SHEET_SIDE,
      gap: 10,
    },
    pair: {
      flexDirection: 'row',
      gap: 10,
    },
  });
