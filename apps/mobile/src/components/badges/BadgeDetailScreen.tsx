import type { BadgeBookEntry, BadgesBookOutput } from '@product/contract';
import { spacing } from '@product/brand';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeckNavButton, DeckNoteCard } from '@/components/deck';
import { Loader } from '@/components/feedback';
import { apiClient } from '@/lib/api';
import { goBackOrHome } from '@/lib/go-back';
import { playTapHaptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { type Theme, useThemedStyles } from '@/theme';
import {
  BOOK_COPY,
  BOOK_QUERY_KEY,
  MATCHES_QUERY_KEY,
  detailQueryKey,
} from './constants/book-copy';
import { detailContent } from './detail-content';
import { startSetHref } from './start-set-href';
import { BadgeDetailCard } from './BadgeDetailCard';
import { BadgeDetailRows } from './BadgeDetailRows';
import { BadgeSheetRow } from './BadgeSheetRow';
import { bookSections, sheetBadgeIds } from './book-content';
import { currentMonthKey, daysLeftInMonth } from './badge-format';
import { visualOf } from './types';
import { useBadgeSheetSwipe } from './useBadgeSheetSwipe';

const BOOK_HREF = '/badges' as Href;

/**
 * The badge sheet. It rises over the collection and you swipe sideways
 * through every badge you can open, earned or not. Hidden badges you have
 * not found stay out of the swipe.
 */
export function BadgeDetailScreen({ badgeId }: { badgeId: string }) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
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
  const swipe = useBadgeSheetSwipe({
    count: Math.max(entries.length, 1),
    startIndex,
    reduceMotion,
  });
  const centred = entries[swipe.index] ?? entries[0];
  const centredId = centred?.badge.id ?? badgeId;
  const centredDetail = useQuery({
    queryKey: detailQueryKey(centredId),
    queryFn: () => apiClient.badges.detail({ id: centredId }),
  });
  const centredRatio = centredDetail.data ? detailContent(centredDetail.data).ratio : null;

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

  return (
    <GestureHandlerRootView style={styles.screen} testID="badge-detail-screen">
      <View style={styles.nav}>
        <DeckNavButton
          accessibilityLabel={BOOK_COPY.closeSheet}
          glyph="close"
          onPage
          onPress={() => goBackOrHome(BOOK_HREF)}
          testID="badge-sheet-close"
        />
      </View>
      {bookQuery.isPending && entries.length === 0 ? (
        <View style={styles.loading}>
          <Loader />
        </View>
      ) : (
        <>
          <BadgeSheetRow
            accessibilityLabel={sheetLabel(centred, swipe.index, entries.length)}
            dragX={swipe.dragX}
            entries={entries}
            gesture={swipe.gesture}
            index={swipe.index}
            onDecrement={() => swipe.goTo(swipe.index - 1)}
            onIncrement={() => swipe.goTo(swipe.index + 1)}
            onSelect={swipe.goTo}
            ratio={centredRatio}
            reduceMotion={reduceMotion}
          />
          <BadgeDetailPage
            badgeId={centredId}
            pinnedBadgeId={bookQuery.data?.pinnedBadgeId ?? null}
          />
        </>
      )}
      <View style={{ height: Math.max(insets.bottom, spacing.md) }} />
    </GestureHandlerRootView>
  );
}

/** One badge in the sheet: the card, the rows, and what to do next. */
export function BadgeDetailPage({
  badgeId,
  pinnedBadgeId,
}: {
  badgeId: string;
  pinnedBadgeId: string | null;
}) {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const queryClient = useQueryClient();
  const detailQuery = useQuery({
    queryKey: detailQueryKey(badgeId),
    queryFn: () => apiClient.badges.detail({ id: badgeId }),
  });
  const clipId = detailQuery.data?.proof?.proofClipId ?? null;
  const clipQuery = useQuery({
    queryKey: ['proof-clip', clipId],
    queryFn: () => apiClient.getProofClip({ clipId: clipId! }),
    enabled: Boolean(clipId),
  });

  if (detailQuery.isPending) {
    return (
      <View style={[styles.page, styles.loading]} testID="badge-detail-loading">
        <Loader />
      </View>
    );
  }

  if (!detailQuery.data) {
    return (
      <View style={styles.page} testID="badge-detail-missing">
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
    );
  }

  const detail = detailQuery.data;
  const content = detailContent(detail);
  const pinned = pinnedBadgeId === badgeId;

  async function onPin() {
    void playTapHaptic();
    await apiClient.badges.pin({ badgeId: pinned ? null : badgeId });
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: BOOK_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: MATCHES_QUERY_KEY }),
    ]);
  }

  async function onPrimary() {
    if (content.earned && !content.nextOpen) {
      router.push({
        pathname: '/badges/share',
        params: {
          badgeId,
          level: String(detail.level),
          ...(content.contestMetric ? { contestMetric: content.contestMetric } : {}),
        },
      } as unknown as Href);
      return;
    }

    router.push(await startSetHref(detail.badge.metric));
  }

  return (
    <View style={styles.page} testID={`badge-detail-page-${badgeId}`}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BadgeDetailCard
          content={content}
          hideBadge
          locked={!content.earned}
          onPin={() => void onPin()}
          onPrimary={() => void onPrimary()}
          pinned={pinned}
          visual={visualOf(detail.badge)}
        />
        <BadgeDetailRows
          content={content}
          onOpenProof={() => {
            if (!content.proofClipId) {
              return;
            }

            router.push({
              pathname: '/proof/[clipId]',
              params: { clipId: content.proofClipId },
            } as unknown as Href);
          }}
          posterUri={clipQuery.data?.posterUrl ?? null}
        />
      </ScrollView>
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

function sheetLabel(entry: BadgeBookEntry | undefined, index: number, total: number): string {
  if (!entry) {
    return BOOK_COPY.title;
  }

  const metal =
    entry.level === 3 ? 'gold' : entry.level === 2 ? 'silver' : entry.level === 1 ? 'bronze' : 'not yet';
  return `${entry.badge.name}, ${metal}, ${index + 1} of ${total}`;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    nav: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      paddingHorizontal: 16,
      paddingTop: spacing.md,
    },
    page: {
      flex: 1,
    },
    loading: {
      alignItems: 'center',
      paddingTop: spacing.xl,
    },
    content: {
      paddingHorizontal: 16,
      paddingBottom: spacing.lg,
    },
  });
