import type { BadgesBookOutput } from '@product/contract';
import { fontSize, fontWeight, spacing } from '@product/brand';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Glyph } from '@/components/icons';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { formatRarityPercent } from './announcement-content';
import { Badge } from './Badge';
import { bookSections, type BookTile, newestTiles } from './book-content';
import { currentMonthKey, daysLeftInMonth } from './badge-format';
import { BOOK_COPY } from './constants/book-copy';

/** How many of your newest badges the strip shows. */
export const BADGE_STRIP_COUNT = 5;
const STRIP_BADGE_SIZE = 52;
const DRIFT_BASE_MS = 3_600;
const DRIFT_STEP_MS = 400;

interface BadgeStripProps {
  book: BadgesBookOutput;
  onPress: () => void;
}

/**
 * The way into your badges, on You under your week: your newest five,
 * drifting a little, with your count and your rarest. The whole card opens
 * the collection.
 */
export function BadgeStrip({ book, onPress }: BadgeStripProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const sections = bookSections(book, currentMonthKey(), daysLeftInMonth());
  const newest = newestTiles(sections, BADGE_STRIP_COUNT);
  const sub = stripLine(book, newest[0]);

  return (
    <Pressable
      accessibilityHint={BOOK_COPY.stripHint}
      accessibilityLabel={`${BOOK_COPY.stripTitle}, ${BOOK_COPY.ofTotal(book.earnedCount, book.totalCount)}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}
      testID="you-open-badges"
    >
      <View style={styles.header}>
        <Text style={styles.title}>{BOOK_COPY.stripTitle}</Text>
        <View style={styles.count}>
          <Text style={styles.countText}>
            {BOOK_COPY.ofTotal(book.earnedCount, book.totalCount)}
          </Text>
          <Glyph color={theme.colors.muted} name="forward" size={14} strokeWidth={2.2} />
        </View>
      </View>
      {newest.length > 0 ? (
        <View style={[styles.lane, newest.length === BADGE_STRIP_COUNT ? styles.laneFull : null]}>
          {newest.map((tile, index) => (
            <DriftingBadge index={index} key={tile.key} tile={tile} />
          ))}
        </View>
      ) : null}
      <Text numberOfLines={1} style={styles.sub}>
        {sub}
      </Text>
    </Pressable>
  );
}

function stripLine(book: BadgesBookOutput, newest: BookTile | undefined): string {
  if (!newest) {
    return BOOK_COPY.stripEmpty;
  }
  const parts = [BOOK_COPY.stripNewest(newest.name)];
  if (book.rarestHeld) {
    const heldBy = book.rarestHeld.rarity
      ? `, ${formatRarityPercent(book.rarestHeld.rarity.share)}`
      : '';
    parts.push(`Rarest: ${book.rarestHeld.name}${heldBy}`);
  }
  return parts.join(' · ');
}

/** Weightless: each badge bobs and tilts a touch, out of step with the rest. */
function DriftingBadge({ tile, index }: { tile: BookTile; index: number }) {
  const reduceMotion = useReduceMotion();
  const phase = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      phase.value = 0;
      return;
    }
    const duration = DRIFT_BASE_MS + index * DRIFT_STEP_MS;
    phase.value = withDelay(
      index * 180,
      withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
  }, [index, phase, reduceMotion]);

  const drift = useAnimatedStyle(() => ({
    transform: [{ translateY: -1.5 + phase.value * 3 }, { rotate: `${-1 + phase.value * 2}deg` }],
  }));

  return (
    <Animated.View style={drift}>
      <Badge
        accessibilityLabel={tile.accessibilityLabel}
        badge={tile.visual}
        count={tile.count}
        level={tile.level}
        size={STRIP_BADGE_SIZE}
        state={tile.state}
      />
    </Animated.View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      marginTop: 12,
      paddingHorizontal: 14,
      paddingTop: 14,
      paddingBottom: 12,
      borderRadius: 22,
      backgroundColor: theme.colors.surface,
    },
    pressed: {
      opacity: 0.85,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    title: {
      color: theme.colors.text,
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
      letterSpacing: -0.3,
    },
    count: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    countText: {
      color: theme.colors.muted,
      fontSize: fontSize.sm,
    },
    lane: {
      flexDirection: 'row',
      justifyContent: 'flex-start',
      gap: 12,
      marginTop: spacing.md,
      marginBottom: spacing.sm,
      paddingHorizontal: 2,
    },
    laneFull: {
      justifyContent: 'space-between',
      gap: 0,
    },
    sub: {
      marginTop: spacing.xs,
      color: theme.colors.muted,
      fontSize: fontSize.meta,
    },
  });
