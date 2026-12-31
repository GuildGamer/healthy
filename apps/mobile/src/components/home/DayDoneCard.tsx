import type { WeekStreak } from '@product/contract';
import { fontSize, fontWeight, radii } from '@product/brand';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Confetti, RollingNumber, useCountUp, usePop } from '@/components/celebration';
import { DeckButton, DeckCardFrame, DeckEyebrow } from '@/components/deck';
import { DayTiles } from '@/components/streak/DayTiles';
import { streakColor } from '@/components/streak/streak-color';
import { STREAK_COPY } from '@/components/streak/streak-copy';
import { isWeekMet, weekStreakLine } from '@/components/streak/week-streak-view';
import type { HealthTip } from '@/components/tips';
import { playMilestoneHaptic } from '@/lib/haptics';
import { playSound } from '@/lib/sound';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { TODAY_COPY } from './constants/today-copy';
import {
  DAY_DONE_ACTION_MARGIN_TOP,
  DAY_DONE_EARNED_LABEL_LINE,
  DAY_DONE_EARNED_LABEL_MARGIN_TOP,
  DAY_DONE_EARNED_PADDING_TOP,
  DAY_DONE_EARNED_TILE_PADDING_V,
  DAY_DONE_EARNED_VALUE_LINE,
  DAY_DONE_SUB_LINE,
  DAY_DONE_SUB_MARGIN_TOP,
  DAY_DONE_TITLE_LINE,
  DAY_DONE_TITLE_MARGIN_TOP,
  DAY_DONE_TOMORROW_LABEL_LINE,
  DAY_DONE_TOMORROW_MARGIN_TOP,
  DAY_DONE_TOMORROW_PADDING_TOP,
  DAY_DONE_TOMORROW_TEXT_LINE,
  DAY_DONE_TOMORROW_TEXT_MARGIN_TOP,
  WEEK_DONE_ACTION_MARGIN_TOP,
  WEEK_DONE_EARNED_PADDING_TOP,
  WEEK_DONE_EARNED_TILE_PADDING_V,
  WEEK_DONE_SUB_MARGIN_TOP,
  WEEK_DONE_TILE_HEIGHT,
  WEEK_DONE_TILE_LABEL_GAP,
  WEEK_DONE_TILES_MARGIN_TOP,
  WEEK_DONE_TITLE_LINE,
  WEEK_DONE_TITLE_MARGIN_TOP,
  WEEK_DONE_TOMORROW_MARGIN_TOP,
  WEEK_DONE_TOMORROW_PADDING_TOP,
  WEEK_DONE_TOMORROW_TEXT_MARGIN_TOP,
} from './day-done-layout';
import { dayKeyName } from './day-keys';
import { ordinal, positionLabel, weeklyRankLabel } from './today-labels';

interface DayDoneCardProps {
  weekday: string;
  completedCount: number;
  totalCount: number;
  pointsToday: number;
  weeklyRank: number | null;
  /** This week's rank before today's points, to say how far today moved it. */
  weeklyRankAtDayStart: number | null;
  weekStreak: WeekStreak | undefined;
  todayKey: string;
  tomorrowTip: HealthTip | null;
  onShare: () => void;
}

/** The deck folded into one card: what the day earned, and one thing for tomorrow. */
export function DayDoneCard({
  weekday,
  completedCount,
  totalCount,
  pointsToday,
  weeklyRank,
  weeklyRankAtDayStart,
  weekStreak,
  todayKey,
  tomorrowTip,
  onShare,
}: DayDoneCardProps) {
  const theme = useTheme();
  const { colors } = theme;
  const styles = useThemedStyles(createStyles);
  const reduceMotion = useReduceMotion();
  const playedMoment = useRef(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const pointsDisplay = useCountUp({ to: pointsToday, withHaptics: false });
  const isMet = isWeekMet(weekStreak);
  const streakPopStyle = usePop(isMet ? 1 : 0);
  const [rankDisplay, setRankDisplay] = useState(weeklyRankAtDayStart ?? weeklyRank ?? 0);
  const [cardOrigin, setCardOrigin] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (playedMoment.current) {
      return;
    }

    playedMoment.current = true;
    void playMilestoneHaptic();
    void playSound('day');
    if (!reduceMotion) {
      setConfettiKey((key) => key + 1);
    }
  }, [reduceMotion]);

  useEffect(() => {
    if (weeklyRank === null) {
      return;
    }

    const frame = requestAnimationFrame(() => setRankDisplay(weeklyRank));
    return () => cancelAnimationFrame(frame);
  }, [weeklyRank]);

  const confettiColors = isMet
    ? [streakColor(theme), colors.primary]
    : [colors.primary, colors.accent];

  return (
    <View
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setCardOrigin({ x: width / 2, y: Math.min(height * 0.35, 120) });
      }}
    >
      <Confetti
        burstKey={confettiKey}
        colors={confettiColors}
        origin={cardOrigin}
        testID="home-day-done-confetti"
      />
      <DeckCardFrame
        fill={colors.surface}
        footer={
          <View style={[styles.action, isMet ? styles.actionWeekMet : null]}>
            <DeckButton
              glyph="share"
              label={TODAY_COPY.shareDay}
              onPress={onShare}
              testID="home-day-done-share"
            />
          </View>
        }
        testID="home-day-done"
      >
        <View style={styles.head}>
          <DeckEyebrow corner={positionLabel(completedCount, totalCount)} label={weekday} />
          <Text numberOfLines={2} style={[styles.title, isMet ? styles.titleWeekMet : null]}>
            {isMet ? STREAK_COPY.weekDone : TODAY_COPY.dayDoneTitle}
          </Text>
          {isMet && weekStreak ? (
            <>
              <Animated.View style={streakPopStyle}>
                <Text style={[styles.sub, styles.streakMilestone, styles.subWeekMet]}>
                  {STREAK_COPY.inARow(weekStreak.weeks)}
                </Text>
              </Animated.View>
              <View style={styles.tilesWeekMet}>
                <DayTiles
                  height={WEEK_DONE_TILE_HEIGHT}
                  labelGap={WEEK_DONE_TILE_LABEL_GAP}
                  tiles={weekStreak.activeDayKeys.slice(-weekStreak.targetDays).map((key) => ({
                    kind: 'done' as const,
                    label: key === todayKey ? STREAK_COPY.today : dayKeyName(key, 'weekday'),
                  }))}
                />
              </View>
            </>
          ) : weekStreak ? (
            <Text style={styles.sub}>{weekStreakLine(weekStreak)}</Text>
          ) : null}
        </View>
        <View style={[styles.earned, isMet ? styles.earnedWeekMet : null]}>
          <EarnedTile
            compact={isMet}
            label={TODAY_COPY.pointsTodayLabel}
            value={`+${pointsDisplay}`}
            testID="home-day-done-points"
          />
          {weeklyRank !== null ? (
            <EarnedTile
              compact={isMet}
              label={weeklyRankLabel(weeklyRank, weeklyRankAtDayStart)}
              testID="home-day-done-rank"
              value={
                <RollingNumber format={ordinal} style={styles.tileValue} value={rankDisplay} />
              }
            />
          ) : null}
        </View>
        {tomorrowTip ? (
          <View style={[styles.tomorrow, isMet ? styles.tomorrowWeekMet : null]}>
            <Text style={styles.tomorrowLabel}>{TODAY_COPY.tomorrowLabel.toUpperCase()}</Text>
            <Text
              numberOfLines={2}
              style={[styles.tomorrowText, isMet ? styles.tomorrowTextWeekMet : null]}
            >
              {tomorrowTip.title}
            </Text>
          </View>
        ) : null}
      </DeckCardFrame>
    </View>
  );
}

function EarnedTile({
  value,
  label,
  compact = false,
  testID,
}: {
  value: string | ReactNode;
  label: string;
  compact?: boolean;
  testID?: string;
}) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={[styles.tile, compact ? styles.tileCompact : null]} testID={testID}>
      {typeof value === 'string' ? (
        <Text style={styles.tileValue}>{value}</Text>
      ) : (
        <View>{value}</View>
      )}
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    head: {
      flexShrink: 0,
    },
    title: {
      color: theme.colors.text,
      fontSize: 40,
      lineHeight: DAY_DONE_TITLE_LINE,
      fontWeight: fontWeight.semibold,
      letterSpacing: -1.2,
      marginTop: DAY_DONE_TITLE_MARGIN_TOP,
    },
    titleWeekMet: {
      lineHeight: WEEK_DONE_TITLE_LINE,
      marginTop: WEEK_DONE_TITLE_MARGIN_TOP,
    },
    sub: {
      color: theme.colors.muted,
      fontSize: fontSize.row,
      lineHeight: DAY_DONE_SUB_LINE,
      marginTop: DAY_DONE_SUB_MARGIN_TOP,
    },
    subWeekMet: {
      marginTop: WEEK_DONE_SUB_MARGIN_TOP,
    },
    streakMilestone: {
      color: streakColor(theme),
      fontWeight: fontWeight.semibold,
    },
    tilesWeekMet: {
      marginTop: WEEK_DONE_TILES_MARGIN_TOP,
    },
    earned: {
      flexShrink: 0,
      flexDirection: 'row',
      gap: 10,
      marginTop: 'auto',
      paddingTop: DAY_DONE_EARNED_PADDING_TOP,
    },
    earnedWeekMet: {
      paddingTop: WEEK_DONE_EARNED_PADDING_TOP,
    },
    tile: {
      flex: 1,
      backgroundColor: theme.colors.background,
      borderRadius: radii.lg,
      paddingHorizontal: 14,
      paddingVertical: DAY_DONE_EARNED_TILE_PADDING_V,
    },
    tileCompact: {
      paddingVertical: WEEK_DONE_EARNED_TILE_PADDING_V,
    },
    tileValue: {
      color: theme.colors.text,
      fontSize: fontSize.sheetTitle,
      lineHeight: DAY_DONE_EARNED_VALUE_LINE,
      fontWeight: fontWeight.semibold,
      letterSpacing: -0.5,
    },
    tileLabel: {
      color: theme.colors.muted,
      fontSize: fontSize.xs,
      lineHeight: DAY_DONE_EARNED_LABEL_LINE,
      marginTop: DAY_DONE_EARNED_LABEL_MARGIN_TOP,
    },
    tomorrow: {
      flexShrink: 0,
      marginTop: DAY_DONE_TOMORROW_MARGIN_TOP,
      paddingTop: DAY_DONE_TOMORROW_PADDING_TOP,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    tomorrowWeekMet: {
      marginTop: WEEK_DONE_TOMORROW_MARGIN_TOP,
      paddingTop: WEEK_DONE_TOMORROW_PADDING_TOP,
    },
    tomorrowLabel: {
      color: theme.colors.muted,
      fontSize: fontSize.xs,
      lineHeight: DAY_DONE_TOMORROW_LABEL_LINE,
      fontWeight: fontWeight.semibold,
      letterSpacing: 0.6,
    },
    tomorrowText: {
      color: theme.colors.text,
      fontSize: fontSize.row,
      lineHeight: DAY_DONE_TOMORROW_TEXT_LINE,
      marginTop: DAY_DONE_TOMORROW_TEXT_MARGIN_TOP,
    },
    tomorrowTextWeekMet: {
      marginTop: WEEK_DONE_TOMORROW_TEXT_MARGIN_TOP,
    },
    action: {
      marginTop: DAY_DONE_ACTION_MARGIN_TOP,
    },
    actionWeekMet: {
      marginTop: WEEK_DONE_ACTION_MARGIN_TOP,
    },
  });
