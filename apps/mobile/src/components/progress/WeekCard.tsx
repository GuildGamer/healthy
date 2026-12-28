import type { WeekStreak } from '@product/contract';
import { fontSize, fontWeight, spacing } from '@product/brand';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DECK_PAGE_CARD_RADIUS, DeckEyebrow } from '@/components/deck';
import { WeekStrip } from '@/components/home/WeekStrip';
import { RecoveriesLeft } from '@/components/streak/RecoveriesLeft';
import { weekStreakLine } from '@/components/streak/week-streak-view';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { PROGRESS_COPY } from './constants/progress-copy';
import { weekLine, weekMeasureUnit, weekRangeLabel } from './progress-labels';
import type { WeekSummary } from './types/progress';
const NUMERAL_SIZE = 72;

interface WeekCardProps {
  summary: WeekSummary;
  weekStartKey: string;
  todayKey: string;
  onPress?: () => void;
  weekStreak?: WeekStreak;
}

/** The week leads: days you showed up, filled as you finish them. */
export function WeekCard({ summary, weekStartKey, todayKey, onPress, weekStreak }: WeekCardProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const line = weekStreak ? weekStreakLine(weekStreak) : weekLine(summary);
  const count = weekStreak ? weekStreak.activeDayKeys.length : summary.shownUpCount;
  const unit = weekStreak ? `of ${weekStreak.targetDays} days` : weekMeasureUnit(summary);

  const body = (
    <>
      <DeckEyebrow corner={weekRangeLabel(weekStartKey)} label={PROGRESS_COPY.weekEyebrow} />
      <View style={styles.measure}>
        <Text style={styles.numeral}>{count}</Text>
        <Text style={styles.unit}>{unit}</Text>
      </View>
      <WeekStrip
        activeDayKeys={keysIn(summary, 'shownUp')}
        beforeDayKeys={keysIn(summary, 'beforeJoining')}
        dayKeys={summary.days.map((day) => day.dayKey)}
        todayKey={todayKey}
        tone={theme.deckCards.tones.walk}
      />
      {line ? <Text style={styles.line}>{line}</Text> : null}
      {weekStreak ? (
        <View style={styles.recoveries}>
          <Text style={styles.recoveriesLabel}>Recoveries</Text>
          <RecoveriesLeft
            color={theme.deckCards.subtext}
            left={weekStreak.recoveriesLeft}
            total={weekStreak.recoveriesPerMonth}
          />
        </View>
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityLabel={`This week: ${count} ${unit}. Open week report.`}
        accessibilityRole="button"
        onPress={onPress}
        style={styles.card}
        testID="progress-week-card"
      >
        {body}
      </Pressable>
    );
  }

  return (
    <View
      accessibilityLabel={`This week: ${count} ${unit}`}
      style={styles.card}
      testID="progress-week-card"
    >
      {body}
    </View>
  );
}

function keysIn(summary: WeekSummary, state: WeekSummary['days'][number]['state']): string[] {
  return summary.days.filter((day) => day.state === state).map((day) => day.dayKey);
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      marginTop: spacing.md,
      padding: 20,
      borderRadius: DECK_PAGE_CARD_RADIUS,
      backgroundColor: theme.deckCards.night,
    },
    measure: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 10,
      marginTop: 12,
    },
    numeral: {
      color: theme.deckCards.text,
      fontSize: NUMERAL_SIZE,
      fontWeight: fontWeight.semibold,
      letterSpacing: -3,
      lineHeight: NUMERAL_SIZE,
    },
    unit: {
      flexShrink: 1,
      color: theme.deckCards.subtext,
      fontSize: fontSize.row,
    },
    recoveries: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 16,
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: theme.deckCards.track,
    },
    recoveriesLabel: {
      color: theme.deckCards.text,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.medium,
    },
    line: {
      color: theme.deckCards.subtext,
      fontSize: fontSize.sm,
      lineHeight: 20,
      marginTop: 12,
    },
  });
