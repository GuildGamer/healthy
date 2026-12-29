import {
  duration,
  fontSize,
  fontWeight,
  lineHeight,
  palettes,
  popSpring,
  radii,
  spacing,
  stagger,
} from '@product/brand';
import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { NoticeIcon, type NoticeIconName } from '@/components/icons';
import { playErrorHaptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { useRevealNotice } from './notice-reveal';

/**
 * `error`: the person's input is wrong, or the action was refused.
 * `warning`: something runs out or needs attention soon.
 * `quiet`: nothing the person did was wrong, such as no connection.
 */
export type InlineNoticeTone = 'error' | 'warning' | 'quiet';

/**
 * Where the notice sits. `top` is under the page or sheet title, and brings
 * itself into view when it appears; `action` is beside the button it is about,
 * where the person is already looking.
 */
export type InlineNoticePlacement = 'top' | 'action';

const SHAKE = [-8, 8, -5, 5, 0];
const ICON_SIZE = 24;
const PILL_ICON_SIZE = 20;

const TONE_ICON: Record<InlineNoticeTone, NoticeIconName> = {
  error: 'alert',
  warning: 'clock',
  quiet: 'offline',
};

/** Orange carries a dark drawing in both modes; white on it is too faint. */
const WARNING_DISC = palettes.dark.warning;
const ON_WARNING_DISC = palettes.dark.background;

/**
 * A message that stays on the page while its state holds, unlike a toast:
 * an action that was refused, a code that expired, no connection.
 *
 * It is a slim bar in the page's own colours, the same shape as the toast. The
 * colour is all in the icon; the words stay plain, in the text colour. A short
 * quiet message (offline) is a pill: being offline is a state, not an alarm.
 */
export function InlineNotice({
  message,
  tone,
  icon = TONE_ICON[tone],
  placement = 'top',
  testID,
}: {
  message: string;
  tone: InlineNoticeTone;
  /** What the message is about, when that is clearer than its tone: a lock for a password. */
  icon?: NoticeIconName;
  placement?: InlineNoticePlacement;
  testID?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const revealNotice = useRevealNotice();
  const isReduceMotionEnabled = useReduceMotion();
  const revealedMessage = useRef<string | null>(null);

  const rise = useSharedValue(isReduceMotionEnabled ? 1 : 0);
  const pop = useSharedValue(isReduceMotionEnabled ? 1 : 0);
  const shake = useSharedValue(0);

  useEffect(() => {
    // Once per message: a notice that is already showing does not pull the page back up.
    if (placement !== 'top' || revealedMessage.current === message) {
      return;
    }
    revealedMessage.current = message;
    revealNotice?.();
  }, [message, placement, revealNotice]);

  useEffect(() => {
    if (tone === 'error') {
      void playErrorHaptic();
    }
    if (isReduceMotionEnabled) {
      rise.value = 1;
      pop.value = 1;
      return;
    }
    rise.value = 0;
    pop.value = 0;
    rise.value = withSpring(1, popSpring);
    pop.value = withDelay(stagger, withSpring(1, popSpring));
    if (tone === 'error') {
      const step = duration.shake / SHAKE.length;
      shake.value = withDelay(
        stagger,
        withSequence(...SHAKE.map((x) => withTiming(x, { duration: step }))),
      );
    }
  }, [isReduceMotionEnabled, message, pop, rise, shake, tone]);

  const riseStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, rise.value * 1.6),
    transform: [{ translateY: (1 - rise.value) * 12 }, { translateX: shake.value }],
  }));
  const popStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, pop.value * 2),
    transform: [{ scale: 0.6 + 0.4 * pop.value }],
  }));

  const { title, body } = splitNotice(message);
  const isPill = tone === 'quiet' && !body;
  const disc = { error: colors.danger, warning: WARNING_DISC, quiet: colors.muted }[tone];
  const { backgroundColor: surface } = styles.surface;

  return (
    <Animated.View
      accessibilityLabel={message}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      accessible
      style={[styles.surface, isPill ? styles.pill : styles.bar, riseStyle]}
      testID={testID}
    >
      <Animated.View style={popStyle}>
        <NoticeIcon
          color={disc}
          glyphColor={tone === 'warning' ? ON_WARNING_DISC : surface}
          name={icon}
          size={isPill ? PILL_ICON_SIZE : ICON_SIZE}
        />
      </Animated.View>
      <View style={styles.words}>
        <Text style={[styles.title, body || isPill ? styles.strong : null]}>{title}</Text>
        {body ? <Text style={styles.body}>{body}</Text> : null}
      </View>
    </Animated.View>
  );
}

/** The first sentence leads in semibold; the rest follows in the muted colour. */
export function splitNotice(message: string): { title: string; body: string } {
  const match = /^(.+?[.!?])\s+(.+)$/su.exec(message.trim());
  if (!match) {
    return { title: message.trim(), body: '' };
  }
  return { title: match[1] ?? message.trim(), body: match[2] ?? '' };
}

function createStyles({ colors, deckCards, scheme }: Theme) {
  const day = scheme !== 'dark';
  const surface = day ? colors.surface : colors.surfaceRaised;
  const edge = day
    ? {
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.border,
        shadowColor: deckCards.shadow,
        shadowOpacity: 1,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 3 },
        elevation: 2,
      }
    : null;

  return StyleSheet.create({
    surface: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: spacing.md,
      backgroundColor: surface,
      ...edge,
    },
    /** One line stands as tall as the toast. */
    bar: {
      minHeight: 50,
      borderRadius: radii.lg,
      paddingVertical: 9,
      paddingLeft: 13,
      paddingRight: 18,
      gap: 12,
    },
    pill: {
      alignSelf: 'flex-start',
      minHeight: 36,
      borderRadius: 18,
      paddingVertical: spacing.sm,
      paddingLeft: spacing.sm,
      paddingRight: 14,
      gap: spacing.sm,
    },
    words: {
      flexShrink: 1,
    },
    title: {
      color: colors.text,
      fontSize: fontSize.row,
      lineHeight: lineHeight.row,
    },
    strong: {
      fontWeight: fontWeight.semibold,
    },
    body: {
      color: colors.muted,
      fontSize: fontSize.meta,
      lineHeight: lineHeight.meta,
    },
  });
}
