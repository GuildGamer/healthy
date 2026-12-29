import { fontSize, fontWeight, palettes, radii, spacing } from '@product/brand';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NoticeIcon } from '@/components/icons';
import { useTheme } from '@/theme';

interface DeckToastProps {
  message: string;
  action?: { label: string; onPress: () => void } | null;
  onDismiss: () => void;
  testID?: string;
}

/**
 * A line at the foot of the screen in the other scheme's colours, so it reads as
 * apart from the page for the few seconds it is there.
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
      <NoticeIcon color={inverse.accentText} glyphColor={inverse.background} name="check" />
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
          <Text style={[styles.action, { color: inverse.accentText }]}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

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
    paddingLeft: 13,
    paddingRight: 18,
    gap: 12,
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
