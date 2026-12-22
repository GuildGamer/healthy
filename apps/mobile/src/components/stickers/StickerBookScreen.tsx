import { fontSize, fontWeight, spacing } from '@product/brand';
import { useQuery } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { DeckNoteCard, DeckPushedPage, DeckSectionTitle } from '@/components/deck';
import { Loader } from '@/components/feedback';
import { apiClient } from '@/lib/api';
import { goBackOrHome } from '@/lib/go-back';
import { type Theme, useThemedStyles } from '@/theme';
import { formatRarityPercent } from './announcement-content';
import { bookSections, bookSummary } from './book-content';
import { BOOK_COPY, BOOK_QUERY_KEY } from './constants/book-copy';
import { currentMonthKey, daysLeftInMonth } from './sticker-format';
import { StickerBookTile } from './StickerBookTile';

const YOU_HREF = '/(tabs)/profile' as Href;

/** Every sticker that exists, grouped, with what you hold and what is left. */
export function StickerBookScreen() {
  const styles = useThemedStyles(createStyles);
  const bookQuery = useQuery({
    queryKey: BOOK_QUERY_KEY,
    queryFn: () => apiClient.stickers.book(),
  });

  return (
    <DeckPushedPage
      onBack={() => goBackOrHome(YOU_HREF)}
      onPullRefresh={() => bookQuery.refetch()}
      testID="sticker-book-screen"
      title={BOOK_COPY.title}
    >
      <BookBody
        book={bookQuery.data}
        isPending={bookQuery.isPending}
        onRetry={() => void bookQuery.refetch()}
      />
      <View style={styles.tail} />
    </DeckPushedPage>
  );
}

function BookBody({
  book,
  isPending,
  onRetry,
}: {
  book: Awaited<ReturnType<typeof apiClient.stickers.book>> | undefined;
  isPending: boolean;
  onRetry: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();

  if (isPending) {
    return (
      <View style={styles.loader}>
        <Loader />
      </View>
    );
  }

  if (!book) {
    return (
      <DeckNoteCard
        action={{ label: BOOK_COPY.tryAgain, onPress: onRetry, testID: 'sticker-book-retry' }}
        body={BOOK_COPY.loadFailedBody}
        glyph="offline"
        testID="sticker-book-error"
        title={BOOK_COPY.loadFailedTitle}
      />
    );
  }

  const sections = bookSections(book, currentMonthKey(), daysLeftInMonth());
  const summary = bookSummary(book, formatRarityPercent);
  const count = BOOK_COPY.ofTotal(book.earnedCount, book.totalCount);

  return (
    <View>
      <Text style={styles.summary}>
        <Text style={styles.summaryCount}>{count}</Text>
        {summary.slice(count.length)}
      </Text>
      {book.earnedCount === 0 ? <Text style={styles.empty}>{BOOK_COPY.emptyLead}</Text> : null}
      {sections.map((section, index) => (
        <View key={section.id}>
          <DeckSectionTitle corner={section.meta} isFirst={index === 0} label={section.title} />
          <View style={styles.grid}>
            {section.tiles.map((tile) => (
              <StickerBookTile
                key={tile.key}
                onPress={() => openTile(router, tile.stickerId, tile.shape)}
                tile={tile}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function openTile(
  router: ReturnType<typeof useRouter>,
  stickerId: string | null,
  shape: string,
): void {
  if (!stickerId) {
    router.push({ pathname: '/stickers/hidden', params: { shape } } as unknown as Href);
    return;
  }

  router.push({ pathname: '/stickers/[id]', params: { id: stickerId } } as unknown as Href);
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    summary: {
      marginTop: spacing.sm,
      color: theme.colors.muted,
      fontSize: fontSize.row,
      lineHeight: 21,
    },
    summaryCount: {
      color: theme.colors.text,
      fontWeight: fontWeight.semibold,
    },
    empty: {
      marginTop: spacing.xs,
      color: theme.colors.text,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.medium,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      rowGap: 16,
      marginHorizontal: -6,
    },
    loader: {
      paddingTop: spacing.xl,
      alignItems: 'center',
    },
    tail: {
      height: spacing.xl,
    },
  });
