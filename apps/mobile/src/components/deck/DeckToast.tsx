import { fontSize, fontWeight, palettes, radii, spacing } from '@product/brand';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GOAT_HEADS, GOAT_HEAD_ASPECT } from '@/components/feedback/goat-heads';
import { useTheme } from '@/theme';

interface DeckToastProps {
  message: string;
  action?: { label: string; onPress: () => void } | null;
  onDismiss: () => void;
  testID?: string;
}

/**
 * A line at the foot of the screen in the other scheme's colours, so it reads as
 * apart from the page, with the goat (joy) popping out of its left edge.
 * Only good news is a toast: errors stay put as notices.
 */
export function DeckToast({ message, action = null, onDismiss, testID }: DeckToastProps) {
  const { scheme } = useTheme();
  const inverse = palettes[scheme === 'dark' ? 'light' : 'dark'];

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.toast, { backgroundColor: inverse.background }]}
      testID={testID}
    >
      <Image accessibilityElementsHidden source={GOAT_HEADS.joy} style={styles.goat} />
      <Pressable accessibilityRole="button" onPress={onDismiss} style={styles.message}>
        <Text numberOfLines={1} style={[styles.text, { color: inverse.text }]}>
          {message}
        </Text>
      </Pressable>
      {action ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={action.onPress}
          testID={testID ? `${testID}-action` : undefined}
        >
          <Text style={[styles.action, { color: inverse.accent }]}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** The goat's head rises a little over the toast's top edge. */
const GOAT_WIDTH = 64;

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: spacing.lg,
    height: 50,
    borderRadius: radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: GOAT_WIDTH + 2,
    paddingRight: 18,
    gap: spacing.md,
  },
  goat: {
    position: 'absolute',
    left: -6,
    bottom: 0,
    width: GOAT_WIDTH,
    height: GOAT_WIDTH / GOAT_HEAD_ASPECT,
  },
  message: {
    flex: 1,
  },
  text: {
    fontSize: fontSize.row,
  },
  action: {
    fontSize: fontSize.row,
    fontWeight: fontWeight.semibold,
  },
});
