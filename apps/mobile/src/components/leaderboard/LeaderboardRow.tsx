import type { LeaderboardEntry } from '@product/client';
import { fontSize, fontWeight, radii, spacing } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { formatPoints } from '@/components/points';
import { type Theme, useThemedStyles } from '@/theme';
import { BOARD_COPY } from './constants/board';
import { LeaderboardFace } from './LeaderboardFace';

const RANK_WIDTH = 26;
const FACE_SIZE = 38;

/** A name and a score, and nothing else. You are "You", so your name is never read back. */
export function LeaderboardRow({
  entry,
  isFirst,
  yourName,
}: {
  entry: LeaderboardEntry;
  isFirst: boolean;
  /** For your initial only. */
  yourName: string;
}) {
  const styles = useThemedStyles(createStyles);
  const name = entry.isCurrentUser ? BOARD_COPY.you : entry.displayName;

  return (
    <View
      accessible
      accessibilityLabel={`${entry.rank}. ${name}, ${entry.points} points`}
      style={[
        styles.row,
        isFirst || entry.isCurrentUser ? null : styles.divider,
        entry.isCurrentUser ? styles.you : null,
      ]}
      testID={`leaderboard-row-${entry.rank}`}
    >
      <Text style={styles.rank}>{entry.rank}</Text>
      <LeaderboardFace
        isYou={entry.isCurrentUser}
        name={entry.isCurrentUser ? yourName : name}
        size={FACE_SIZE}
      />
      <Text numberOfLines={1} style={styles.name}>
        {name}
      </Text>
      <Text style={styles.points}>{formatPoints(entry.points)}</Text>
    </View>
  );
}

/** The "···" between the top three and the people around you. */
export function LeaderboardGap() {
  const styles = useThemedStyles(createStyles);
  return (
    <Text accessibilityElementsHidden style={styles.gap} testID="leaderboard-gap">
      ···
    </Text>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
      paddingHorizontal: spacing.xs,
    },
    divider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    you: {
      marginHorizontal: -spacing.sm,
      paddingHorizontal: 12,
      borderRadius: radii.md + 2,
      backgroundColor: theme.colors.surface,
    },
    rank: {
      width: RANK_WIDTH,
      color: theme.colors.muted,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
      textAlign: 'center',
    },
    name: {
      flex: 1,
      color: theme.colors.text,
      fontSize: fontSize.row,
      fontWeight: fontWeight.medium,
    },
    points: {
      color: theme.colors.text,
      fontSize: fontSize.row,
      fontWeight: fontWeight.semibold,
    },
    gap: {
      color: theme.colors.muted,
      fontSize: fontSize.meta,
      letterSpacing: 3,
      textAlign: 'center',
      paddingVertical: 6,
    },
  });
