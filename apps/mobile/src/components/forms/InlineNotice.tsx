import { duration, fontSize, lineHeight, radii, spacing } from '@product/brand';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';
import { Glyph, type GlyphName } from '@/components/icons';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { useTheme } from '@/theme';
import { useRevealNotice } from './notice-reveal';

/**
 * `error`: the person's input is wrong, or the action was refused.
 * `warning`: something runs out or needs attention soon.
 * `quiet`: nothing the person did was wrong, such as no connection.
 */
export type InlineNoticeTone = 'error' | 'warning' | 'quiet';

/**
 * Where the notice sits. `top` is under the page or sheet title, and brings
 * itself into view when it appears; `action` is just above the button it is
 * about, where the person is already looking.
 */
export type InlineNoticePlacement = 'top' | 'action';

/**
 * A message that stays on the page while its state holds, unlike a toast:
 * an action that was refused, a code that expired, no connection. The colour
 * is in the glyph; the text stays in the text colour so it reads in both modes.
 */
export function InlineNotice({
  message,
  tone,
  icon,
  placement = 'top',
  testID,
}: {
  message: string;
  tone: InlineNoticeTone;
  icon: GlyphName;
  placement?: InlineNoticePlacement;
  testID?: string;
}) {
  const { colors } = useTheme();
  const revealNotice = useRevealNotice();
  const isReduceMotionEnabled = useReduceMotion();
  const opacity = useRef(new Animated.Value(isReduceMotionEnabled ? 1 : 0)).current;

  const revealedMessage = useRef<string | null>(null);

  useEffect(() => {
    // Once per message: a notice that is already showing does not pull the page back up.
    if (placement !== 'top' || revealedMessage.current === message) {
      return;
    }
    revealedMessage.current = message;
    revealNotice?.();
  }, [message, placement, revealNotice]);

  useEffect(() => {
    if (isReduceMotionEnabled) {
      opacity.setValue(1);
      return;
    }

    const fadeIn = Animated.timing(opacity, {
      toValue: 1,
      duration: duration.fill,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    fadeIn.start();
    return () => fadeIn.stop();
  }, [isReduceMotionEnabled, opacity]);

  const fill =
    tone === 'error'
      ? colors.dangerSurface
      : tone === 'warning'
        ? colors.warningSurface
        : colors.surfaceRaised;
  const glyphColor =
    tone === 'error' ? colors.danger : tone === 'warning' ? colors.warning : colors.muted;

  return (
    <Animated.View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={[styles.notice, { backgroundColor: fill, opacity }]}
      testID={testID}
    >
      <Glyph color={glyphColor} name={icon} size={18} strokeWidth={2} />
      <Text style={[styles.message, { color: colors.text }]}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.md,
  },
  message: {
    flex: 1,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
  },
});
