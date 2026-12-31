import type { MatchStanding } from '@product/client';
import { fontSize, fontWeight, lineHeight, spacing } from '@product/brand';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { PinnedBadge } from '@/components/badges/PinnedBadge';
import { RollingNumber, usePop } from '@/components/celebration';
import { SyncStatusLine } from '@/components/feedback/SyncStatusLine';
import { type Theme, useThemedStyles } from '@/theme';
import { BoardFace, type BoardFaceHandlers, reactAccessibility } from './BoardFace';
import type { GroupRules } from './group-rule-copy';
import { displayNameFor } from './group-today';
import { BOARD_COPY, GROUPS_COPY } from './match-copy';
import { formatBoardScore } from './match-metric';

const FACE_SIZE = 38;

interface BoardListProps {
  rows: readonly MatchStanding[];
  rules: GroupRules;
  handlers: BoardFaceHandlers;
  /** Your reps still waiting to sync, already counted in what you see. */
  pendingBonus: number;
  /** Fires a pop on your rank when you pass someone on the board. */
  yourRankPopKey: number;
  onOpenMember: (userId: string) => void;
}

/** Everyone the podium does not hold, as a divider list. */
export function BoardList({
  rows,
  rules,
  handlers,
  pendingBonus,
  yourRankPopKey,
  onOpenMember,
}: BoardListProps) {
  return (
    <View testID="match-standings">
      {rows.map((row, index) => (
        <BoardListRow
          handlers={handlers}
          isFirst={index === 0}
          key={row.userId}
          onOpen={row.isPending ? undefined : () => onOpenMember(row.userId)}
          pendingBonus={row.isYou ? pendingBonus : 0}
          rankPopKey={row.isYou ? yourRankPopKey : 0}
          row={row}
          rules={rules}
        />
      ))}
    </View>
  );
}

function todayLine(row: MatchStanding, isOpen: boolean): string | null {
  if (row.isPending) {
    return BOARD_COPY.invited;
  }

  if (!isOpen) {
    return null;
  }

  return row.doneToday ? BOARD_COPY.doneToday : BOARD_COPY.notYetToday;
}

/** No score is a dash, not a zero. */
function scoreText(rules: GroupRules, score: number): string {
  return score > 0
    ? formatBoardScore(rules.scoringMode, rules.metric, score).value
    : GROUPS_COPY.noPlace;
}

function BoardListRow({
  row,
  rules,
  handlers,
  isFirst,
  pendingBonus,
  rankPopKey,
  onOpen,
}: {
  row: MatchStanding;
  rules: GroupRules;
  handlers: BoardFaceHandlers;
  isFirst: boolean;
  pendingBonus: number;
  rankPopKey: number;
  onOpen: (() => void) | undefined;
}) {
  const styles = useThemedStyles(createStyles);
  const rankPopStyle = usePop(rankPopKey);
  const score = row.score + pendingBonus;
  const hasScore = score > 0 && !row.isPending;
  const today = todayLine(row, handlers.isOpen);

  return (
    <Pressable
      accessibilityHint={onOpen ? BOARD_COPY.openMemberSetsHint : undefined}
      accessibilityRole={onOpen ? 'button' : undefined}
      disabled={!onOpen}
      onPress={onOpen}
      {...reactAccessibility(row, handlers)}
      style={({ pressed }) => [
        styles.row,
        isFirst || row.isYou ? null : styles.divided,
        row.isYou ? styles.you : null,
        row.isPending ? styles.pending : null,
        pressed ? styles.pressed : null,
      ]}
      testID={`match-standing-${row.userId}`}
    >
      <Animated.View style={rankPopStyle}>
        {hasScore ? (
          <RollingNumber format={String} style={styles.rank} value={row.rank} />
        ) : (
          <Text style={styles.rank}>{GROUPS_COPY.noPlace}</Text>
        )}
      </Animated.View>
      <BoardFace handlers={handlers} size={FACE_SIZE} standing={row} />
      <View style={styles.body}>
        <View style={styles.nameRow}>
          <Text numberOfLines={1} style={styles.name}>
            {displayNameFor(row)}
          </Text>
          <PinnedBadge badgeId={row.pinnedBadgeId} level={row.pinnedBadgeLevel} />
        </View>
        {today ? <Text style={styles.today}>{today}</Text> : null}
      </View>
      <View style={styles.scoreBlock}>
        {row.isPending ? null : <Text style={styles.score}>{scoreText(rules, score)}</Text>}
        {pendingBonus > 0 ? (
          <SyncStatusLine
            compact
            label="syncing"
            testID={`match-standing-sync-${row.userId}`}
            tone="syncing"
          />
        ) : null}
      </View>
    </Pressable>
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
    you: {
      marginHorizontal: -spacing.sm,
      paddingHorizontal: 12,
      borderRadius: 14,
      backgroundColor: theme.colors.surface,
    },
    pending: {
      opacity: 0.5,
    },
    pressed: {
      opacity: 0.7,
    },
    rank: {
      width: 26,
      color: theme.colors.muted,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
      textAlign: 'center',
    },
    body: {
      flex: 1,
      minWidth: 0,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    name: {
      flexShrink: 1,
      color: theme.colors.text,
      fontSize: fontSize.row,
      fontWeight: fontWeight.medium,
      lineHeight: lineHeight.row,
    },
    today: {
      color: theme.colors.muted,
      fontSize: fontSize.meta,
      lineHeight: lineHeight.meta,
    },
    scoreBlock: {
      alignItems: 'flex-end',
      gap: 2,
    },
    score: {
      color: theme.colors.text,
      fontSize: fontSize.row,
      fontWeight: fontWeight.semibold,
    },
  });
