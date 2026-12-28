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
import { bookRows, keptTiles } from './book-content';
import { BOOK_COPY, BOOK_QUERY_KEY } from './constants/book-copy';
import { BadgeBookRow } from './BadgeBookRow';
import { BadgeBookTile } from './BadgeBookTile';

const YOU_HREF = '/(tabs)/profile' as Href;

/** Every badge that exists, grouped, with what you hold and what is left. */
export function BadgeBookScreen() {
  const styles = useThemedStyles(createStyles);
  const bookQuery = useQuery({
    queryKey: BOOK_QUERY_KEY,
    queryFn: () => apiClient.badges.book(),
  });

  return (
    <DeckPushedPage
      onBack={() => goBackOrHome(YOU_HREF)}
      onPullRefresh={() => bookQuery.refetch()}
      testID="badge-book-screen"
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
  book: Awaited<ReturnType<typeof apiClient.badges.book>> | undefined;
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
        action={{ label: BOOK_COPY.tryAgain, onPress: onRetry, testID: 'badge-book-retry' }}
        body={BOOK_COPY.loadFailedBody}
        glyph="offline"
        testID="badge-book-error"
        title={BOOK_COPY.loadFailedTitle}
      />
    );
  }

  const rows = bookRows(book);
  const kept = keptTiles(book);
  const count = BOOK_COPY.ofTotal(book.earnedCount, book.totalCount);
  const rarest = book.rarestHeld
    ? BOOK_COPY.rarest(
        book.rarestHeld.name,
        book.rarestHeld.rarity ? formatRarityPercent(book.rarestHeld.rarity.share) : null,
      )
    : null;

  return (
    <View>
      <Text style={styles.summary}>
        <Text style={styles.summaryCount}>{count}</Text>
        {rarest ? ` · ${rarest}` : ''}
      </Text>
      {book.earnedCount === 0 ? <Text style={styles.empty}>{BOOK_COPY.emptyLead}</Text> : null}
      <View style={styles.rows}>
        {rows.map((row) => (
          <BadgeBookRow
            key={row.tile.key}
            onPress={() => openTile(router, row.tile.badgeId)}
            row={row}
          />
        ))}
      </View>
      {kept.length > 0 ? (
        <View>
          <DeckSectionTitle corner={String(kept.length)} label={BOOK_COPY.keptTitle} />
          <View style={styles.grid}>
            {kept.map((tile) => (
              <BadgeBookTile
                key={tile.key}
                onPress={() => openTile(router, tile.badgeId)}
                tile={tile}
              />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function openTile(router: ReturnType<typeof useRouter>, badgeId: string | null): void {
  if (!badgeId) {
    router.push('/badges/hidden' as Href);
    return;
  }

  router.push({ pathname: '/badges/[id]', params: { id: badgeId } } as unknown as Href);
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
    rows: {
      marginTop: spacing.md,
      gap: 10,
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
