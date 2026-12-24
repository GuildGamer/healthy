import { spacing } from '@product/brand';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { DeckNavButton, DeckNoteCard } from '@/components/deck';
import { Loader } from '@/components/feedback';
import { apiClient } from '@/lib/api';
import { goBackOrHome } from '@/lib/go-back';
import { playTapHaptic } from '@/lib/haptics';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { BOOK_COPY, BOOK_QUERY_KEY, detailQueryKey } from './constants/book-copy';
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
  const { width } = useWindowDimensions();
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
  const [index, setIndex] = useState(() => Math.max(0, ids.indexOf(badgeId)));
  const startIndex = Math.max(0, ids.indexOf(badgeId));

  function onScrollEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  }

  return (
    <View style={styles.screen} testID="badge-detail-screen">
      <View style={styles.nav}>
        <DeckNavButton
          accessibilityLabel={BOOK_COPY.closeSheet}
          glyph="close"
          onPage
          onPress={() => goBackOrHome(BOOK_HREF)}
          testID="badge-sheet-close"
        />
      </View>
      <FlatList
        key={ids.length}
        data={ids}
        getItemLayout={(_, itemIndex) => ({ length: width, offset: width * itemIndex, index: itemIndex })}
        horizontal
        initialScrollIndex={startIndex}
        keyExtractor={(id) => id}
        onMomentumScrollEnd={onScrollEnd}
        pagingEnabled
        renderItem={({ item }) => <BadgeDetailPage badgeId={item} width={width} />}
        showsHorizontalScrollIndicator={false}
        testID="badge-sheet-pages"
        windowSize={3}
      />
      {ids.length > 1 ? <SheetDots count={ids.length} index={index} /> : null}
    </View>
  );
}

function SheetDots({ count, index }: { count: number; index: number }) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View accessibilityLabel={`${index + 1} of ${count}`} style={styles.dots}>
      {Array.from({ length: count }, (_, dot) => (
        <View
          key={dot}
          style={[
            styles.dot,
            dot === index
              ? { width: 16, backgroundColor: theme.colors.text }
              : { backgroundColor: theme.colors.border },
          ]}
        />
      ))}
    </View>
  );
}

/** One badge in the sheet: the card, the rows, and what to do next. */
export function BadgeDetailPage({ badgeId, width }: { badgeId: string; width: number }) {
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

  async function onPin() {
    void playTapHaptic();
    await apiClient.badges.pin({ badgeId });
    await queryClient.invalidateQueries({ queryKey: BOOK_QUERY_KEY });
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
    dots: {
      flexDirection: 'row',
      justifyContent: 'center',
      flexWrap: 'wrap',
      gap: 5,
      paddingTop: spacing.sm,
      paddingBottom: spacing.lg,
      paddingHorizontal: 24,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
  });
