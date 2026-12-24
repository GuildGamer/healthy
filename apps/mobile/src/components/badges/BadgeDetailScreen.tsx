import { fontSize, fontWeight, spacing } from '@product/brand';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeckNavButton, DeckNoteCard } from '@/components/deck';
import { Loader } from '@/components/feedback';
import { apiClient } from '@/lib/api';
import { goBackOrHome } from '@/lib/go-back';
import { playTapHaptic } from '@/lib/haptics';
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
import { bookSections, sheetBadgeIds } from './book-content';
import { currentMonthKey, daysLeftInMonth } from './badge-format';
import { visualOf } from './types';

const BOOK_HREF = '/badges' as Href;

/**
 * The badge sheet. It rises over the collection and you swipe sideways
 * through every badge you can open, earned or not. Hidden badges you have
 * not found stay out of the swipe.
 */
export function BadgeDetailScreen({ badgeId }: { badgeId: string }) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [pageWidth, setPageWidth] = useState(0);
  const bookQuery = useQuery({
    queryKey: BOOK_QUERY_KEY,
    queryFn: () => apiClient.badges.book(),
  });
  const ids = useMemo(() => {
    const all = bookQuery.data
      ? sheetBadgeIds(bookSections(bookQuery.data, currentMonthKey(), daysLeftInMonth()))
      : [];
    return all.includes(badgeId) ? all : [badgeId];
  }, [badgeId, bookQuery.data]);
  const startIndex = Math.max(0, ids.indexOf(badgeId));
  const [index, setIndex] = useState(startIndex);

  useEffect(() => {
    setIndex(startIndex);
  }, [startIndex, ids.length]);

  function onScreenLayout(event: LayoutChangeEvent) {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== pageWidth) {
      setPageWidth(nextWidth);
    }
  }

  function onScrollEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (pageWidth <= 0) {
      return;
    }

    setIndex(Math.round(event.nativeEvent.contentOffset.x / pageWidth));
  }

  return (
    <View onLayout={onScreenLayout} style={styles.screen} testID="badge-detail-screen">
      <View style={styles.nav}>
        <DeckNavButton
          accessibilityLabel={BOOK_COPY.closeSheet}
          glyph="close"
          onPage
          onPress={() => goBackOrHome(BOOK_HREF)}
          testID="badge-sheet-close"
        />
      </View>
      {pageWidth > 0 ? (
        <FlatList
          key={`${ids.length}-${pageWidth}`}
          data={ids}
          getItemLayout={(_, itemIndex) => ({
            length: pageWidth,
            offset: pageWidth * itemIndex,
            index: itemIndex,
          })}
          horizontal
          initialScrollIndex={startIndex}
          keyExtractor={(id) => id}
          onMomentumScrollEnd={onScrollEnd}
          pagingEnabled
          renderItem={({ item }) => (
            <BadgeDetailPage
              badgeId={item}
              pinnedBadgeId={bookQuery.data?.pinnedBadgeId ?? null}
              width={pageWidth}
            />
          )}
          showsHorizontalScrollIndicator={false}
          testID="badge-sheet-pages"
          windowSize={3}
        />
      ) : (
        <View style={styles.loading}>
          <Loader />
        </View>
      )}
      {ids.length > 1 ? (
        <Text
          accessibilityLabel={`${index + 1} of ${ids.length}`}
          style={[styles.pager, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}
        >
          {BOOK_COPY.sheetPage(index + 1, ids.length)}
        </Text>
      ) : (
        <View style={{ height: Math.max(insets.bottom, spacing.md) }} />
      )}
    </View>
  );
}

/** One badge in the sheet: the card, the rows, and what to do next. */
export function BadgeDetailPage({
  badgeId,
  pinnedBadgeId,
  width,
}: {
  badgeId: string;
  pinnedBadgeId: string | null;
  width: number;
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
      <View style={[styles.page, styles.loading, { width }]} testID="badge-detail-loading">
        <Loader />
      </View>
    );
  }

  if (!detailQuery.data) {
    return (
      <View style={[styles.page, { width }]} testID="badge-detail-missing">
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
    <View style={[styles.page, { width }]} testID={`badge-detail-page-${badgeId}`}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BadgeDetailCard
          content={content}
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
    pager: {
      color: theme.colors.muted,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.medium,
      paddingTop: spacing.sm,
      textAlign: 'center',
    },
  });
