import { fontSize, fontWeight, spacing } from '@product/brand';
import { type AccessibilityActionEvent, Pressable, StyleSheet, Text } from 'react-native';
import { Glyph } from '@/components/icons';
import { type Theme, useTheme, useThemedStyles } from '@/theme';

interface DeckNextLabelProps {
  /** What the next card is, or null on the last card. */
  nextTitle: string | null;
  cardCount: number;
  activeIndex: number;
  onNext: () => void;
  onPrevious: () => void;
}

/**
 * Names the card behind and deals it on a tap, for anyone who does not swipe.
 * Also the deck's adjustable control, so VoiceOver can deal either way.
 */
export function DeckNextLabel({
  nextTitle,
  cardCount,
  activeIndex,
  onNext,
  onPrevious,
}: DeckNextLabelProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const canGoForward = activeIndex < cardCount - 1;

  function handleAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === 'increment') {
      onNext();
      return;
    }

    if (event.nativeEvent.actionName === 'decrement') {
      onPrevious();
    }
  }

  return (
    <Pressable
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      accessibilityLabel={nextTitle ? `Next: ${nextTitle}` : "Today's cards"}
      accessibilityRole="adjustable"
      accessibilityValue={{ text: `Card ${activeIndex + 1} of ${cardCount}` }}
      accessible
      onAccessibilityAction={handleAction}
      onPress={canGoForward ? onNext : undefined}
      style={styles.row}
      testID="home-deck-next"
    >
      {nextTitle ? (
        <>
          <Text numberOfLines={1} style={styles.text}>
            Next: {nextTitle}
          </Text>
          <Glyph color={colors.muted} name="forward" size={16} />
        </>
      ) : null}
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      minHeight: 28,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      paddingVertical: spacing.xs,
    },
    text: {
      flexShrink: 1,
      color: theme.colors.muted,
      fontSize: fontSize.meta,
      fontWeight: fontWeight.medium,
    },
  });
