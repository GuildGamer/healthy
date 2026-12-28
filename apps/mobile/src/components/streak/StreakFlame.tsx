import { fontWeight } from '@product/brand';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Glyph } from '@/components/icons';
import { useTheme, withAlpha } from '@/theme';
import { streakColor } from './streak-color';
import { weeksLabel } from './streak-copy';

/** The weekly streak at a glance: lit with its number, grey before there is one. */
export function StreakFlame({ weeks, onPress }: { weeks: number; onPress: () => void }) {
  const theme = useTheme();
  const isLit = weeks > 0;
  const color = isLit ? streakColor(theme) : theme.colors.muted;

  return (
    <Pressable
      accessibilityLabel={`Streak: ${weeksLabel(weeks)}`}
      accessibilityRole="button"
      hitSlop={8}
      onPress={onPress}
      style={[
        styles.pill,
        { backgroundColor: isLit ? withAlpha(color, 0.14) : theme.colors.surfaceRaised },
      ]}
      testID="home-streak-flame"
    >
      <Glyph color={color} name={isLit ? 'flameFilled' : 'flame'} size={20} />
      <Text style={[styles.count, { color }]}>{weeks}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 40,
    borderRadius: 20,
    paddingLeft: 11,
    paddingRight: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  count: { fontSize: 17, fontWeight: fontWeight.bold },
});
