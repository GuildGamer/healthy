import type { ListLeaderboardOutput } from '@product/client';
import { fontSize, fontWeight, lineHeight, spacing } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeckButton } from '@/components/deck';
import { formatPoints } from '@/components/points';
import { type Theme, useThemedStyles } from '@/theme';
import { boardBarLine, boardMove } from './board-rows';
import { BOARD_COPY } from './constants/board';
import { LeaderboardFace } from './LeaderboardFace';
import type { BoardStanding } from './types/board';

interface BoardStandingBarProps {
  board: ListLeaderboardOutput;
  standing: BoardStanding;
  /** For your initial only; your public name is never read back to you. */
  name: string;
  isShowing: boolean;
  onShowMe: () => void;
}

/** Your place, always in sight, and what it takes to move up one. */
export function BoardStandingBar({
  board,
  standing,
  name,
  isShowing,
  onShowMe,
}: BoardStandingBarProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const move = boardMove(standing, board.currentUserRankAtDayStart ?? null);
  const isRanked = standing.kind === 'ranked';

  return (
    <View style={[styles.foot, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
      <View style={styles.bar} testID="leaderboard-standing">
        <View accessible style={styles.row}>
          <Text style={styles.rank}>{isRanked ? standing.rank : BOARD_COPY.noPlace}</Text>
          <LeaderboardFace isYou name={name} size={38} />
          <View style={styles.body}>
            <Text style={styles.name}>{BOARD_COPY.you}</Text>
            <Text style={styles.line}>{boardBarLine(standing)}</Text>
          </View>
          {isRanked ? (
            <View style={styles.right}>
              <Text style={styles.points}>{formatPoints(standing.points)}</Text>
              {move ? (
                <Text style={[styles.line, move.isUp ? styles.up : null]}>{move.label}</Text>
              ) : null}
            </View>
          ) : null}
        </View>
        {standing.kind === 'hidden' ? (
          <DeckButton
            label={BOARD_COPY.showMe}
            loading={isShowing}
            onPress={onShowMe}
            testID="leaderboard-show-me"
            variant="tonal"
          />
        ) : null}
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    foot: {
      paddingHorizontal: 12,
      paddingTop: spacing.sm,
    },
    bar: {
      gap: 12,
      paddingVertical: 16,
      paddingLeft: 12,
      paddingRight: 16,
      borderRadius: 26,
      backgroundColor: theme.deckCards.night,
      // A soft lift by day; the fill does the work at night.
      ...(theme.deckCards.hasToneRail
        ? {
            shadowColor: theme.colors.text,
            shadowOpacity: 0.08,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 12 },
            elevation: 3,
          }
        : null),
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    rank: {
      minWidth: 26,
      color: theme.deckCards.text,
      fontSize: fontSize.callout,
      fontWeight: fontWeight.semibold,
      textAlign: 'center',
    },
    body: {
      flex: 1,
    },
    name: {
      color: theme.deckCards.text,
      fontSize: fontSize.row,
      fontWeight: fontWeight.semibold,
      lineHeight: lineHeight.row,
    },
    line: {
      color: theme.deckCards.subtext,
      fontSize: fontSize.meta,
      lineHeight: lineHeight.meta,
    },
    right: {
      alignItems: 'flex-end',
    },
    points: {
      color: theme.deckCards.text,
      fontSize: fontSize.callout,
      fontWeight: fontWeight.semibold,
      lineHeight: lineHeight.callout,
    },
    up: {
      color: theme.colors.accentText,
    },
  });
