import { fontWeight } from '@product/brand';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Glyph, type GlyphName } from '@/components/icons';
import { useTheme } from '@/theme';
import { BADGE_SHEET_BUTTON, BADGE_SHEET_DAY } from './constants';

interface BadgeSheetButtonProps {
  label: string;
  onPress: () => void;
  tone: 'primary' | 'quiet';
  glyph?: GlyphName;
  accessibilityLabel?: string;
  testID?: string;
  /** Share the row equally. A full-width button must not grow, or it collapses once the sheet has a height. */
  fill?: boolean;
}

/** Round sheet control. Quiet buttons use the raised fill, not the deck tonal. */
export function BadgeSheetButton({
  label,
  onPress,
  tone,
  glyph,
  accessibilityLabel,
  testID,
  fill = false,
}: BadgeSheetButtonProps) {
  const theme = useTheme();
  const quietFill = theme.scheme === 'light' ? BADGE_SHEET_DAY.raised : theme.colors.surfaceRaised;
  const fillColour = tone === 'primary' ? theme.colors.primary : quietFill;
  const color = tone === 'primary' ? theme.colors.onPrimary : theme.colors.text;

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        fill && styles.fill,
        { backgroundColor: fillColour, opacity: pressed ? 0.8 : 1 },
      ]}
      testID={testID}
    >
      <View style={styles.content}>
        {glyph ? <Glyph color={color} name={glyph} size={18} /> : null}
        <Text numberOfLines={1} style={[styles.label, { color }]}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: BADGE_SHEET_BUTTON,
    borderRadius: BADGE_SHEET_BUTTON / 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    alignSelf: 'stretch',
  },
  fill: {
    flex: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: fontWeight.semibold,
  },
});
