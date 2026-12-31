import type { WeekStreak } from '@product/contract';
import { fontSize, fontWeight, radii, spacing } from '@product/brand';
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
import { WEEK_DONE_LAYOUT } from './constants/week-done-layout';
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
          <View style={[styles.action, isMet && styles.weekAction]}>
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
        <View style={isMet ? styles.weekHead : styles.head}>
          <DeckEyebrow corner={positionLabel(completedCount, totalCount)} label={weekday} />
          <Text
            adjustsFontSizeToFit={isMet}
            numberOfLines={isMet ? 1 : 2}
            style={[styles.title, isMet && styles.weekTitle]}
          >
            {isMet ? STREAK_COPY.weekDone : TODAY_COPY.dayDoneTitle}
          </Text>
          {isMet && weekStreak ? (
            <>
              <Animated.View style={streakPopStyle}>
                <Text style={[styles.sub, styles.streakMilestone]}>
                  {STREAK_COPY.inARow(weekStreak.weeks)}
                </Text>
              </Animated.View>
              <View style={styles.tiles}>
                <DayTiles
                  density="compact"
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
        <View style={[styles.earned, isMet && styles.weekEarned]}>
          <EarnedTile
            label={TODAY_COPY.pointsTodayLabel}
            isCompact={isMet}
            value={`+${pointsDisplay}`}
            testID="home-day-done-points"
          />
          {weeklyRank !== null ? (
            <EarnedTile
              label={weeklyRankLabel(weeklyRank, weeklyRankAtDayStart)}
              isCompact={isMet}
              testID="home-day-done-rank"
              value={
                <RollingNumber
                  format={ordinal}
                  style={StyleSheet.flatten([styles.tileValue, isMet && styles.weekTileValue])}
                  value={rankDisplay}
                />
              }
            />
          ) : null}
        </View>
        {tomorrowTip ? (
          <View style={[styles.tomorrow, isMet && styles.weekTomorrow]}>
            <Text style={[styles.tomorrowLabel, isMet && styles.weekTomorrowLabel]}>
              {TODAY_COPY.tomorrowLabel.toUpperCase()}
            </Text>
            <Text
              numberOfLines={WEEK_DONE_LAYOUT.tomorrowTextMaxLines}
              style={[styles.tomorrowText, isMet && styles.weekTomorrowText]}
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
  testID,
  isCompact,
}: {
  value: string | ReactNode;
  label: string;
  testID?: string;
  isCompact: boolean;
}) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={[styles.tile, isCompact && styles.weekTile]} testID={testID}>
      {typeof value === 'string' ? (
        <Text style={[styles.tileValue, isCompact && styles.weekTileValue]}>{value}</Text>
      ) : (
        <View style={isCompact && styles.weekValueSlot}>{value}</View>
      )}
      <Text
        adjustsFontSizeToFit={isCompact}
        numberOfLines={isCompact ? 1 : undefined}
        style={[styles.tileLabel, isCompact && styles.weekTileLabel]}
      >
        {label}
      </Text>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    head: {
      flexShrink: 1,
      minHeight: 0,
      overflow: 'hidden',
    },
    title: {
      color: theme.colors.text,
      fontSize: 40,
      fontWeight: fontWeight.semibold,
      letterSpacing: -1.2,
      marginTop: 12,
    },
    sub: {
      color: theme.colors.muted,
      fontSize: fontSize.row,
      marginTop: spacing.sm,
    },
    streakMilestone: {
      color: streakColor(theme),
      fontWeight: fontWeight.semibold,
      lineHeight: WEEK_DONE_LAYOUT.streakLineHeight,
      marginTop: WEEK_DONE_LAYOUT.streakMarginTop,
    },
    tiles: {
      marginTop: WEEK_DONE_LAYOUT.tilesMarginTop,
    },
    earned: {
      flexShrink: 0,
      flexDirection: 'row',
      gap: 10,
      marginTop: 'auto',
      paddingTop: spacing.md,
    },
    tile: {
      flex: 1,
      backgroundColor: theme.colors.background,
      borderRadius: radii.lg,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    tileValue: {
      color: theme.colors.text,
      fontSize: fontSize.sheetTitle,
      fontWeight: fontWeight.semibold,
      letterSpacing: -0.5,
    },
    tileLabel: {
      color: theme.colors.muted,
      fontSize: fontSize.xs,
      marginTop: 2,
    },
    tomorrow: {
      flexShrink: 0,
      marginTop: spacing.md,
      paddingTop: 14,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    tomorrowLabel: {
      color: theme.colors.muted,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.semibold,
      letterSpacing: 0.6,
    },
    tomorrowText: {
      color: theme.colors.text,
      fontSize: fontSize.row,
      lineHeight: 21,
      marginTop: 6,
    },
    action: {
      marginTop: 18,
    },
    weekHead: {
      flexShrink: 0,
    },
    weekTitle: {
      fontSize: WEEK_DONE_LAYOUT.titleFontSize,
      lineHeight: WEEK_DONE_LAYOUT.titleLineHeight,
      marginTop: WEEK_DONE_LAYOUT.titleMarginTop,
    },
    weekEarned: {
      paddingTop: WEEK_DONE_LAYOUT.earnedPaddingTop,
    },
    weekTile: {
      paddingVertical: WEEK_DONE_LAYOUT.earnedTilePaddingVertical,
    },
    weekTileValue: {
      lineHeight: WEEK_DONE_LAYOUT.earnedValueLineHeight,
    },
    /** A rolled rank stacks the old value above the new one; only the new one's line shows. */
    weekValueSlot: {
      height: WEEK_DONE_LAYOUT.earnedValueLineHeight,
      justifyContent: 'flex-end',
      overflow: 'hidden',
    },
    weekTileLabel: {
      lineHeight: WEEK_DONE_LAYOUT.earnedLabelLineHeight,
      marginTop: 0,
    },
    weekTomorrow: {
      marginTop: WEEK_DONE_LAYOUT.tomorrowMarginTop,
      paddingTop: WEEK_DONE_LAYOUT.tomorrowPaddingTop,
    },
    weekTomorrowLabel: {
      lineHeight: WEEK_DONE_LAYOUT.tomorrowLabelLineHeight,
    },
    weekTomorrowText: {
      lineHeight: WEEK_DONE_LAYOUT.tomorrowTextLineHeight,
      marginTop: WEEK_DONE_LAYOUT.tomorrowTextMarginTop,
    },
    weekAction: {
      marginTop: WEEK_DONE_LAYOUT.footerMarginTop,
    },
  });
