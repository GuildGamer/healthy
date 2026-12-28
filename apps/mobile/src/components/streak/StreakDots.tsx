import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';
import { streakColor } from './streak-color';

/** One dot per day the week asks for, filled per day moved. */
export function StreakDots({ filled, total }: { filled: number; total: number }) {
  const theme = useTheme();
  const { colors } = theme;

  return (
    <View style={styles.row} testID="home-streak-dots">
      {Array.from({ length: total }, (_, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            index < filled
              ? { backgroundColor: streakColor(theme) }
              : { borderWidth: 1.5, borderColor: colors.muted },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4 },
  dot: { width: 9, height: 9, borderRadius: 5 },
});
