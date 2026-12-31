import type { MatchListItem, PastGroupsSummaryOutput } from '@product/client';
import { fontSize, spacing } from '@product/brand';
import { useQuery } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DeckNoteCard, DeckSectionTitle } from '@/components/deck';
import { RefreshableScroll } from '@/components/feedback';
import { liveGroupsQueryOptions, pastGroupsSummaryQueryOptions } from '@/lib/home-bootstrap';
import { type Theme, useThemedStyles } from '@/theme';
import { GroupListRow, PastGroupsRow } from './GroupListRow';
import { GroupsEmptyCard } from './GroupsEmptyCard';
import { GroupsSkeleton } from './GroupsSkeleton';
import { pastGroupsSummary } from './group-history';
import { GROUPS_COPY } from './match-copy';

/** The Groups segment: who has done today in each live group, and the past folded away. */
export function MatchesListScreen() {
  const styles = useThemedStyles(createStyles);
  const liveQuery = useQuery(liveGroupsQueryOptions());
  const summaryQuery = useQuery(pastGroupsSummaryQueryOptions());

  return (
    <RefreshableScroll
      contentContainerStyle={styles.content}
      onPullRefresh={() => Promise.all([liveQuery.refetch(), summaryQuery.refetch()])}
      style={styles.screen}
      testID="matches-list-screen"
    >
      <GroupsBody
        hasFailed={liveQuery.isError}
        isPending={liveQuery.isPending}
        live={liveQuery.data ?? []}
        onRetry={() => {
          void liveQuery.refetch();
          void summaryQuery.refetch();
        }}
        summary={summaryQuery.data ?? null}
      />
    </RefreshableScroll>
  );
}

function GroupsBody({
  live,
  summary,
  isPending,
  hasFailed,
  onRetry,
}: {
  live: readonly MatchListItem[];
  summary: PastGroupsSummaryOutput | null;
  isPending: boolean;
  hasFailed: boolean;
  onRetry: () => void;
}) {
  const router = useRouter();

  if (isPending && live.length === 0) {
    return <GroupsSkeleton />;
  }

  if (hasFailed && live.length === 0) {
    return (
      <DeckNoteCard
        action={{ label: GROUPS_COPY.tryAgain, onPress: onRetry, testID: 'matches-retry' }}
        body={GROUPS_COPY.loadFailedBody}
        glyph="offline"
        testID="matches-load-failed"
        title={GROUPS_COPY.loadFailedTitle}
      />
    );
  }

  return (
    <>
      {live.length > 0 ? (
        <View testID="matches-live">
          <DeckSectionTitle corner={GROUPS_COPY.doneTodayHint} isFirst label={GROUPS_COPY.live} />
          {live.map((item, index) => (
            <GroupListRow
              isFirst={index === 0}
              item={item}
              key={item.id}
              onPress={() => router.navigate(`/matches/${item.id}`)}
            />
          ))}
        </View>
      ) : (
        <GroupsEmptyCard onStart={() => router.navigate('/matches/create')} />
      )}
      {summary && summary.endedCount > 0 ? (
        <PastGroupsRow
          onPress={() => router.navigate('/matches/past')}
          summary={pastGroupsSummary(summary)}
        />
      ) : null}
      <VerifyClipLink />
    </>
  );
}

function VerifyClipLink() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/v/new' as Href)}
      style={styles.verifyRow}
      testID="matches-verify-clip"
    >
      <Text style={styles.verifyLabel}>{GROUPS_COPY.verifyClip}</Text>
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: spacing.xl,
    },
    verifyRow: {
      marginTop: spacing.md,
      paddingVertical: spacing.sm,
    },
    verifyLabel: {
      color: theme.colors.muted,
      fontSize: fontSize.sm,
    },
  });
