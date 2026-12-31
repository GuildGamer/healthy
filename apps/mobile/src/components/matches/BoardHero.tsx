import type { MatchBoard } from '@product/client';
import { fontSize, spacing } from '@product/brand';
import { matchTimeLeft } from '@product/contract/match-board';
import { StyleSheet, Text, View } from 'react-native';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { GroupCard, GroupCardLine } from './GroupCard';
import { GroupFaceStack, stackFacesFrom } from './GroupFaceStack';
import { GroupDaySquares } from './GroupDaySquares';
import { GroupMeasure } from './GroupMeasure';
import { dayStripUnit } from './group-days';
import { groupRuleTitle } from './group-rule-copy';
import { groupToneFor } from './group-tone';
import { groupBest, groupTitle } from './group-today';
import { BOARD_COPY, WEEK_COPY } from './match-copy';
import { formatBoardScore } from './match-metric';
import { isWeekBoard } from './week-round';

const STATUS_CORNER = { completed: 'Ended', cancelled: 'Cancelled' } as const;

function cornerFor(match: MatchBoard): string {
  if (match.status !== 'open') {
    return STATUS_CORNER[match.status];
  }

  const left = matchTimeLeft(match.endsAt);
  return isWeekBoard(match) ? `${WEEK_COPY.week(match.weekInfo.week)} · ${left}` : left;
}

function BoardScoreMeasure({ match, toneColor }: { match: MatchBoard; toneColor?: string }) {
  const best = groupBest(match.standings);
  if (!best) {
    return (
      <GroupMeasure caption={BOARD_COPY.noScoreYet} numeralColor={toneColor} score="–" unit="" />
    );
  }

  const formatted = formatBoardScore(match.scoringMode, match.metric, best.score);
  const unit = match.dayStrip ? dayStripUnit(match.dayStrip) : formatted.unit;

  return (
    <GroupMeasure
      caption={`${BOARD_COPY.groupBest} · ${best.holder}`}
      numeralColor={toneColor}
      score={match.dayStrip ? best.score : formatted.value}
      unit={unit}
    />
  );
}

/**
 * The board's one colour card: the rule, time left, the group's best score
 * and who holds it. Before anyone joins there is nothing to rank, so it sells
 * the invite.
 */
export function BoardHero({ match, isWaiting }: { match: MatchBoard; isWaiting: boolean }) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const tone = groupToneFor(theme, match);
  const you = match.standings.find((row) => row.isYou);

  return (
    <GroupCard
      corner={cornerFor(match)}
      rules={match}
      testID="match-board-hero"
      title={groupTitle(match.standings, match)}
    >
      {isWaiting ? (
        <View testID="match-waiting">
          <GroupCardLine>{BOARD_COPY.waitingBody(groupRuleTitle(match))}</GroupCardLine>
          <View style={styles.seats}>
            <GroupFaceStack faces={stackFacesFrom(match.standings)} />
            <Text style={styles.seatsText}>{BOARD_COPY.seats(match.participantCount)}</Text>
          </View>
        </View>
      ) : (
        <>
          <BoardScoreMeasure match={match} toneColor={tone.railColor ?? undefined} />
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
        </>
      )}
      {match.status === 'cancelled' ? (
        <GroupCardLine>{BOARD_COPY.cancelledBody}</GroupCardLine>
      ) : null}
    </GroupCard>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    seats: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: spacing.md,
    },
    seatsText: {
      color: theme.deckCards.subtext,
      fontSize: fontSize.sm,
    },
    days: {
      marginTop: spacing.md,
      gap: 6,
    },
    daysLabel: {
      color: theme.deckCards.subtext,
      fontSize: fontSize.xs,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    },
  });
