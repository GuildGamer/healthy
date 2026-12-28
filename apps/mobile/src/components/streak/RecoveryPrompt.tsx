import type { WeekStreak } from '@product/contract';
import { fontSize, fontWeight, spacing } from '@product/brand';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DeckButton, DeckSheetModal, DeckSheetSub, DeckSheetTitle } from '@/components/deck';
import { dayKeyName } from '@/components/home/day-keys';
import { Glyph } from '@/components/icons';
import { type Theme, useTheme, useThemedStyles, withAlpha } from '@/theme';
import { type DayTile, DayTiles } from './DayTiles';
import { RecoveriesLeft } from './RecoveriesLeft';
import { streakColor } from './streak-color';
import { STREAK_COPY } from './streak-copy';

function tilesFor(streak: WeekStreak, todayKey: string): DayTile[] {
  const recovery = streak.recovery;
  if (!recovery) {
    return [];
  }

  const isUsed = recovery.state === 'used';
  return [
    ...recovery.activeDayKeys.map((key) => ({
      kind: 'done' as const,
      label: key === todayKey ? STREAK_COPY.today : dayKeyName(key, 'weekday'),
    })),
    ...Array.from({ length: recovery.days }, () => ({
      kind: isUsed ? ('recovered' as const) : ('gap' as const),
      label: isUsed ? STREAK_COPY.recovered : STREAK_COPY.recovery,
    })),
  ];
}

/**
 * A short week, told once: the offer on the first open, the result after the
 * set that used it. Put off with "Not now", the offer waits as a row on Today.
 */
export function RecoveryPrompt({
  streak,
  todayKey,
  forceOpen = false,
  onForceHandled,
}: {
  streak: WeekStreak | undefined;
  todayKey: string;
  /** Opened from the push, so shown again even if already put off. */
  forceOpen?: boolean;
  onForceHandled?: () => void;
}) {
  const theme = useTheme();
  const { colors } = theme;
  const styles = useThemedStyles(createStyles);
  const recovery = streak?.recovery ?? null;
  const seenKey = recovery ? `streak_recovery_${recovery.state}_${recovery.weekKey}` : null;
  const [openKey, setOpenKey] = useState<string | null>(null);

  useEffect(() => {
    if (!seenKey) {
      return;
    }

    let isCancelled = false;
    void SecureStore.getItemAsync(seenKey).then((seen) => {
      if (!isCancelled && (seen === null || forceOpen)) {
        setOpenKey(seenKey);
        onForceHandled?.();
      }
    });
    return () => {
      isCancelled = true;
    };
  }, [seenKey, forceOpen, onForceHandled]);

  if (!streak || !recovery || !seenKey) {
    return null;
  }

  function close() {
    setOpenKey(null);
    void SecureStore.setItemAsync(seenKey as string, '1');
  }

  const isUsed = recovery.state === 'used';

  return (
    <>
      {isUsed ? null : (
        <Pressable
          accessibilityRole="button"
          onPress={() => setOpenKey(seenKey)}
          style={styles.row}
          testID="home-recovery-row"
        >
          <View style={styles.disc}>
            <Glyph color={streakColor(theme)} name="recover" size={20} />
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>{STREAK_COPY.rowTitle(streak.weeks)}</Text>
            <Text style={styles.rowBody}>{STREAK_COPY.rowBody}</Text>
          </View>
          <Glyph color={colors.muted} name="forward" size={16} />
        </Pressable>
      )}
      <DeckSheetModal onDismiss={close} testID="home-recovery-sheet" visible={openKey === seenKey}>
        <DayTiles tiles={tilesFor(streak, todayKey)} />
        <DeckSheetTitle>
          {isUsed
            ? STREAK_COPY.usedTitle(streak.weeks)
            : recovery.days === 1
              ? STREAK_COPY.offerTitle
              : STREAK_COPY.offerTitleMany(recovery.days)}
        </DeckSheetTitle>
        <DeckSheetSub>
          {isUsed
            ? STREAK_COPY.usedBody(Math.max(1, streak.activeDayKeys.length))
            : STREAK_COPY.offerBody(recovery.days, streak.weeks)}
        </DeckSheetSub>
        <View style={styles.actions}>
          <DeckButton label={isUsed ? STREAK_COPY.done : STREAK_COPY.doSet} onPress={close} />
          {isUsed ? null : (
            <DeckButton label={STREAK_COPY.notNow} onPress={close} variant="quiet" />
          )}
          <RecoveriesLeft left={streak.recoveriesLeft} total={streak.recoveriesPerMonth} />
        </View>
      </DeckSheetModal>
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: 20,
      backgroundColor: theme.colors.surface,
    },
    disc: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: withAlpha(streakColor(theme), 0.14),
    },
    rowText: { flex: 1 },
    rowTitle: { color: theme.colors.text, fontSize: fontSize.row, fontWeight: fontWeight.semibold },
    rowBody: { color: theme.colors.muted, fontSize: fontSize.meta, marginTop: 1 },
    actions: { marginTop: 26, gap: spacing.sm },
  });
