import { spacing } from '@product/brand';
import { StyleSheet, View } from 'react-native';
import { type Theme, useThemedStyles } from '@/theme';

const DOT_SIZE = 6;
const ACTIVE_DOT_WIDTH = 20;

interface DeckDotsProps {
  doneCount: number;
  cardCount: number;
  activeIndex: number;
}

/**
 * Where you are in the day: finished cards first, then the one on top. Only a
 * picture of progress; the line below it is the control and what a screen
 * reader hears, so these stay out of the way of both.
 */
export function DeckDots({ doneCount, cardCount, activeIndex }: DeckDotsProps) {
  const styles = useThemedStyles(createStyles);
  const doneDots = Array.from({ length: doneCount }, (_, index) => `done-${index}`);
  const cardDots = Array.from({ length: cardCount }, (_, index) => index);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.row}
      testID="home-deck-dots"
    >
      {doneDots.map((key) => (
        <View key={key} style={[styles.dot, styles.done]} />
      ))}
      {cardDots.map((index) => (
        <View key={index} style={[styles.dot, index === activeIndex ? styles.active : null]} />
      ))}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 6,
      paddingTop: spacing.xs,
    },
    dot: {
      width: DOT_SIZE,
      height: DOT_SIZE,
      borderRadius: DOT_SIZE / 2,
      backgroundColor: theme.colors.surfaceRaised,
    },
    done: {
      backgroundColor: theme.colors.primary,
      opacity: theme.deckCards.hasToneRail ? 0.35 : 1,
    },
    active: {
      width: ACTIVE_DOT_WIDTH,
      backgroundColor: theme.colors.text,
    },
  });
