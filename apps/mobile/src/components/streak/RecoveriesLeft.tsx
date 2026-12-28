import { fontSize } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { Glyph } from '@/components/icons';
import { useTheme, withAlpha } from '@/theme';
import { streakColor } from './streak-color';
import { STREAK_COPY } from './streak-copy';

/** This month's recoveries as marks, with the number beside them. */
export function RecoveriesLeft({
  left,
  total,
  color,
}: {
  left: number;
  total: number;
  color?: string;
}) {
  const theme = useTheme();
  const { colors } = theme;
  const amber = streakColor(theme);

  return (
    <View style={styles.row}>
      <View style={styles.marks}>
        {Array.from({ length: total }, (_, index) => (
          <View
            key={index}
            style={[
              styles.mark,
              {
                backgroundColor: index < left ? withAlpha(amber, 0.14) : colors.surfaceRaised,
              },
            ]}
          >
            <Glyph color={index < left ? amber : colors.muted} name="recover" size={14} />
          </View>
        ))}
      </View>
      <Text style={[styles.text, { color: color ?? colors.muted }]}>{STREAK_COPY.left(left)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  marks: { flexDirection: 'row', gap: 5 },
  mark: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: fontSize.meta },
});
