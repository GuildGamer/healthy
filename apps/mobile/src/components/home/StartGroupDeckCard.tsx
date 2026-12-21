import { fontSize, fontWeight, spacing } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { DeckButton, DeckCardFrame, DeckEyebrow } from '@/components/deck';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { TODAY_COPY } from './constants/today-copy';

interface StartGroupDeckCardProps {
  onStart: () => void;
}

/** The end of a day with no live group: the way to start one. */
export function StartGroupDeckCard({ onStart }: StartGroupDeckCardProps) {
  const { colors, deckCards } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <DeckCardFrame
      fill={colors.background}
      footer={
        <View style={styles.action}>
          <DeckButton
            label={TODAY_COPY.startGroupAction}
            onPress={onStart}
            testID="home-start-group-act"
          />
        </View>
      }
      railColor={deckCards.hasToneRail ? deckCards.tones.strength : null}
      testID="home-start-group"
      variant="outline"
    >
      <DeckEyebrow
        glyph="strength"
        label={TODAY_COPY.groupEyebrow}
        labelColor={deckCards.hasToneRail ? deckCards.tones.strength : undefined}
      />
      <Text style={styles.title}>{TODAY_COPY.startGroupTitle}</Text>
      <Text style={styles.body}>{TODAY_COPY.startGroupBody}</Text>
    </DeckCardFrame>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    title: {
      color: theme.colors.text,
      fontSize: fontSize.xxl,
      fontWeight: fontWeight.semibold,
      letterSpacing: -1,
      lineHeight: 34,
      marginTop: 14,
    },
    body: {
      color: theme.colors.muted,
      fontSize: fontSize.row,
      lineHeight: 22,
      marginTop: spacing.md,
    },
    action: {
      marginTop: 18,
    },
  });
