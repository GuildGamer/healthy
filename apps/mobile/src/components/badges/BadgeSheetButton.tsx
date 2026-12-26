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
}

/** Round sheet control. Quiet buttons use the raised fill, not the deck tonal. */
export function BadgeSheetButton({
  label,
  onPress,
  tone,
  glyph,
  accessibilityLabel,
  testID,
}: BadgeSheetButtonProps) {
  const theme = useTheme();
  const quietFill = theme.scheme === 'light' ? BADGE_SHEET_DAY.raised : theme.colors.surfaceRaised;
  const fill = tone === 'primary' ? theme.colors.primary : quietFill;
  const color = tone === 'primary' ? theme.colors.onPrimary : theme.colors.text;

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: fill, opacity: pressed ? 0.8 : 1 }]}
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
