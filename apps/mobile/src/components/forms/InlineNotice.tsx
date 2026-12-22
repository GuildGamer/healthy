import {
  duration,
  fontSize,
  fontWeight,
  lineHeight,
  popSpring,
  radii,
  spacing,
  stagger,
} from '@product/brand';
import { Image } from 'expo-image';
import { useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { GOAT_HEADS, GOAT_HEAD_ASPECT } from '@/components/feedback/goat-heads';
import { Glyph, type GlyphName } from '@/components/icons';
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
 * itself into view when it appears; `action` is where the button it is about
 * sits: pass that button as `children` and the notice holds it.
 */
export type InlineNoticePlacement = 'top' | 'action';

const HEAD_WIDTH = 88;
const HEAD_HEIGHT = HEAD_WIDTH / GOAT_HEAD_ASPECT;
/** How far the head rises over the panel's top edge. */
const HEAD_RISE = 22;
const BADGE = 24;
const PILL_HEAD_WIDTH = 38;
const SHAKE = [-8, 8, -5, 5, 0];

/**
 * A message that stays on the page while its state holds, unlike a toast:
 * an action that was refused, a code that expired, no connection.
 *
 * The goat shows the feeling (shook, focus, sleepy) and the colour sits on a
 * small badge on his chin; the words stay plain, in the text colour. Errors and
 * warnings are a panel with his head breaking out of its top edge. The quiet
 * tone (connection) is a pill: being offline is a state, not an alarm.
 */
export function InlineNotice({
  message,
  tone,
  icon,
  placement = 'top',
  testID,
  children,
}: {
  message: string;
  tone: InlineNoticeTone;
  /** Kept for callers; the goat and the badge now carry the feeling. */
  icon?: GlyphName;
  placement?: InlineNoticePlacement;
  testID?: string;
  /** The action this notice is about (its button), held inside the notice. */
  children?: ReactNode;
}) {
  const theme = useTheme();
  const revealNotice = useRevealNotice();
  const isReduceMotionEnabled = useReduceMotion();
  const revealedMessage = useRef<string | null>(null);

  const rise = useSharedValue(isReduceMotionEnabled ? 1 : 0);
  const head = useSharedValue(isReduceMotionEnabled ? 1 : 0);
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
      head.value = 1;
      return;
    }
    rise.value = 0;
    head.value = 0;
    rise.value = withSpring(1, popSpring);
    head.value = withDelay(stagger, withSpring(1, popSpring));
    if (tone === 'error') {
      const step = duration.shake / SHAKE.length;
      shake.value = withDelay(
        stagger,
        withSequence(...SHAKE.map((x) => withTiming(x, { duration: step }))),
      );
    }
  }, [head, isReduceMotionEnabled, message, rise, shake, tone]);

  const riseStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, rise.value * 1.6),
    transform: [{ translateY: (1 - rise.value) * 12 }, { translateX: shake.value }],
  }));
  const headStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, head.value * 2),
    transform: [{ scale: 0.6 + 0.4 * head.value }],
  }));

  const { title, body } = splitNotice(message);
  const styles = useThemedStyles(createStyles);

  // The pill is for a short state ("Offline"). A connection message with more to say
  // is the panel with the sleepy goat and no badge, so it never stretches into a box.
  if (tone === 'quiet' && !body && !children) {
    return (
      <Animated.View
        accessible
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={[styles.pill, riseStyle]}
        testID={testID}
      >
        <Animated.View pointerEvents="none" style={[styles.pillHead, headStyle]}>
          <Image accessibilityElementsHidden source={GOAT_HEADS.sleepy} style={styles.fill} />
        </Animated.View>
        <Text style={styles.pillText}>
          <Text style={styles.strong}>{title}</Text>
          {body ? <Text style={styles.muted}>{` ${body}`}</Text> : null}
        </Text>
        {children ? <View style={styles.held}>{children}</View> : null}
      </Animated.View>
    );
  }

  const badgeColor = tone === 'error' ? theme.colors.danger : theme.colors.warning;
  const headSource =
    tone === 'error' ? GOAT_HEADS.shook : tone === 'warning' ? GOAT_HEADS.focus : GOAT_HEADS.sleepy;

  return (
    <Animated.View
      accessible={!children}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={[styles.panel, riseStyle]}
      testID={testID}
    >
      <View style={styles.row}>
        <Text style={styles.message}>
          <Text style={styles.strong}>{title}</Text>
          {body ? <Text style={styles.muted}>{` ${body}`}</Text> : null}
        </Text>
      </View>
      {children ? <View style={styles.held}>{children}</View> : null}
      <Animated.View pointerEvents="none" style={[styles.head, headStyle]}>
        <Image accessibilityElementsHidden source={headSource} style={styles.fill} />
        {tone === 'quiet' ? null : (
          <View style={[styles.badge, { backgroundColor: badgeColor }]}>
            {tone === 'error' ? (
              <Text style={styles.bang}>!</Text>
            ) : (
              <Glyph color="#FFFFFF" name="clock" size={14} strokeWidth={2.4} />
            )}
          </View>
        )}
      </Animated.View>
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
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
      }
    : null;

  return StyleSheet.create({
    panel: {
      marginTop: spacing.md + HEAD_RISE,
      borderRadius: radii.lg,
      backgroundColor: surface,
      paddingTop: 14,
      paddingBottom: 14,
      paddingHorizontal: 12,
      ...edge,
    },
    row: {
      minHeight: HEAD_HEIGHT - HEAD_RISE - 14,
      justifyContent: 'center',
      paddingLeft: HEAD_WIDTH - 2,
      paddingRight: 4,
    },
    message: {
      fontSize: fontSize.sm,
      lineHeight: lineHeight.sm,
      color: colors.text,
    },
    strong: {
      color: colors.text,
      fontWeight: fontWeight.semibold,
    },
    muted: {
      color: colors.muted,
      fontWeight: fontWeight.regular,
    },
    held: {
      marginTop: spacing.md,
    },
    head: {
      position: 'absolute',
      left: 0,
      top: -HEAD_RISE,
      width: HEAD_WIDTH,
      height: HEAD_HEIGHT,
    },
    fill: {
      width: '100%',
      height: '100%',
    },
    badge: {
      position: 'absolute',
      left: HEAD_WIDTH - BADGE - 6,
      top: HEAD_HEIGHT - BADGE - 4,
      width: BADGE,
      height: BADGE,
      borderRadius: BADGE / 2,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: surface,
    },
    bang: {
      color: '#FFFFFF',
      fontSize: 15,
      lineHeight: 17,
      fontWeight: fontWeight.bold,
    },
    pill: {
      alignSelf: 'flex-start',
      marginTop: spacing.md,
      minHeight: 38,
      borderRadius: 19,
      backgroundColor: surface,
      paddingLeft: PILL_HEAD_WIDTH + 8,
      paddingRight: 14,
      paddingVertical: 9,
      justifyContent: 'center',
      ...edge,
    },
    pillHead: {
      position: 'absolute',
      left: 2,
      top: -8,
      width: PILL_HEAD_WIDTH,
      height: PILL_HEAD_WIDTH / GOAT_HEAD_ASPECT,
    },
    pillText: {
      fontSize: fontSize.sm,
      lineHeight: lineHeight.sm,
      color: colors.text,
    },
  });
}
