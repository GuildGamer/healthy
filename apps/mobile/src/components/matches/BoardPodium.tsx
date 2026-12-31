import type { MatchBoard, MatchStanding } from '@product/client';
import { fontSize, fontWeight, lineHeight, spacing } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { PinnedBadge } from '@/components/badges/PinnedBadge';
import { SyncStatusLine } from '@/components/feedback/SyncStatusLine';
import { Podium, tonePodium } from '@/components/podium';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { BoardFace, type BoardFaceHandlers, reactAccessibility } from './BoardFace';
import { duelStatus } from './board-lead';
import { GroupDaySquares } from './GroupDaySquares';
import { groupToneFor } from './group-tone';
import { displayNameFor } from './group-today';
import { BOARD_COPY } from './match-copy';
import { formatBoardScore } from './match-metric';

interface BoardPodiumProps {
  match: MatchBoard;
  places: readonly MatchStanding[];
  handlers: BoardFaceHandlers;
  /** Your reps still waiting to sync, already counted in what you see. */
  pendingBonus: number;
  onOpenMember: (userId: string) => void;
}

/** The leaders in the group's own colour, then what the podium alone cannot say. */
export function BoardPodium({
  match,
  places,
  handlers,
  pendingBonus,
  onOpenMember,
}: BoardPodiumProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const tone = groupToneFor(theme, match);
  const colors = tonePodium({
    tone: tone.tone,
    fill: tone.fill,
    isPale: theme.deckCards.hasToneRail,
  });
  const you = match.standings.find((row) => row.isYou);
  const duel = duelStatus(match);

  return (
    <View>
      <Podium
        colors={colors}
        places={places.map((row) => {
          const score = row.score + (row.isYou ? pendingBonus : 0);
          const { value, unit } = formatBoardScore(match.scoringMode, match.metric, score);
          const scoreLabel = unit ? `${value} ${unit}` : value;
          return {
            key: row.userId,
            rank: row.rank,
            name: displayNameFor(row),
            isYou: row.isYou,
            score,
            scoreLabel,
            nameMark: <PinnedBadge badgeId={row.pinnedBadgeId} level={row.pinnedBadgeLevel} />,
            note:
              row.isYou && pendingBonus > 0 ? (
                <SyncStatusLine
                  compact
                  label="syncing"
                  testID={`match-standing-sync-${row.userId}`}
                  tone="syncing"
                />
              ) : null,
            accessibilityLabel: `${row.rank}. ${displayNameFor(row)}, ${scoreLabel}${
              handlers.isOpen && row.doneToday ? `, ${BOARD_COPY.doneToday}` : ''
            }`,
            accessibilityHint: BOARD_COPY.openMemberSetsHint,
            ...reactAccessibility(row, handlers),
            onPress: () => onOpenMember(row.userId),
            renderFace: (size) => <BoardFace handlers={handlers} size={size} standing={row} />,
            testID: `match-standing-${row.userId}`,
          };
        })}
        testID="match-board-podium"
      />
      {duel ? (
        <View style={styles.duel} testID="match-duel">
          <Text style={styles.duelHeadline}>{duel.headline}</Text>
          {duel.detail ? <Text style={styles.duelDetail}>{duel.detail}</Text> : null}
        </View>
      ) : null}
      {match.dayStrip ? (
        <View style={styles.days}>
          <Text style={styles.daysLabel}>{BOARD_COPY.yourDays}</Text>
          <GroupDaySquares
            movedDayKeys={you?.movedDayKeys ?? []}
            strip={match.dayStrip}
            toneColor={tone.tone}
          />
        </View>
      ) : null}
      {match.status === 'cancelled' ? (
        <Text style={styles.duelDetail}>{BOARD_COPY.cancelledBody}</Text>
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    duel: {
      alignItems: 'center',
      gap: 6,
      marginTop: spacing.lg,
    },
    duelHeadline: {
      color: theme.colors.text,
      fontSize: fontSize.xl,
      fontWeight: fontWeight.semibold,
      letterSpacing: -0.5,
      lineHeight: lineHeight.xl,
      textAlign: 'center',
    },
    duelDetail: {
      color: theme.colors.muted,
      fontSize: fontSize.md,
      lineHeight: lineHeight.md,
      textAlign: 'center',
    },
    days: {
      marginVertical: spacing.md,
    },
    daysLabel: {
      color: theme.colors.muted,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.semibold,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
  });
