import type { MatchListItem, MatchStanding } from '@product/client';
import { fontSize, fontWeight, spacing } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { DeckPageNav } from '@/components/deck';
import { goBackOrHome } from '@/lib/go-back';
import { type Theme, useThemedStyles } from '@/theme';
import { GroupPage } from './GroupPage';
import { displayNameFor, groupTitle } from './group-today';
import { formatScore } from './match-metric';
import { GROUPS_COPY } from './match-copy';

const BACK_HREF = '/(tabs)/challenges';

/** A group on the live list. In a contest played in weeks, its scores are this week's points. */
type PreviewItem = MatchListItem & { countsPoints?: boolean };

/** Name and standings from the live list, while the full board is still loading. */
export function GroupBoardPreview({ item }: { item: PreviewItem }) {
  const styles = useThemedStyles(createStyles);
  const standings = item.standings ?? item.roster;

  return (
    <GroupPage
      nav={
        <DeckPageNav onBack={() => goBackOrHome(BACK_HREF)} title={groupTitle(standings, item)} />
      }
      testID="match-board-preview"
    >
      {standings.map((row, index) => (
        <PreviewStanding isFirst={index === 0} key={row.userId} row={row} rules={item} />
      ))}
    </GroupPage>
  );
}

function PreviewStanding({
  row,
  rules,
  isFirst,
}: {
  row: MatchStanding;
  rules: PreviewItem;
  isFirst: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  const score =
    row.score > 0
      ? formatScore(rules, row.score).value
      : GROUPS_COPY.noPlace;

  return (
    <View
      style={[styles.row, isFirst ? null : styles.divided]}
      testID={`match-preview-standing-${row.userId}`}
    >
      <Text style={styles.rank}>{row.score > 0 ? String(row.rank) : GROUPS_COPY.noPlace}</Text>
      <Text numberOfLines={1} style={styles.name}>
        {displayNameFor(row)}
      </Text>
      <Text style={styles.score}>{score}</Text>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 9,
      paddingHorizontal: spacing.xs,
    },
    divided: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    rank: {
      width: 26,
      color: theme.colors.muted,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
      textAlign: 'center',
    },
    name: {
      flex: 1,
      minWidth: 0,
      color: theme.colors.text,
      fontSize: fontSize.row,
      fontWeight: fontWeight.medium,
    },
    score: {
      color: theme.colors.text,
      fontSize: fontSize.row,
      fontWeight: fontWeight.semibold,
    },
  });
