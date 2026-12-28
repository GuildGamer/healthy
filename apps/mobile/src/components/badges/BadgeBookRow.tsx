import { fontSize, fontWeight } from '@product/brand';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type Theme, useThemedStyles } from '@/theme';
import { Badge } from './Badge';
import type { BookRow } from './book-content';

const ROW_BADGE_SIZE = 92;

/** One badge you can earn: how, how far along, and what is left. */
export function BadgeBookRow({ row, onPress }: { row: BookRow; onPress: () => void }) {
  const styles = useThemedStyles(createStyles);
  const { tile } = row;

  return (
    <Pressable
      accessibilityLabel={`${tile.accessibilityLabel}. ${row.howToEarn}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
      testID={`badge-tile-${tile.key}`}
    >
      <Badge
        badge={tile.visual}
        count={tile.count}
        level={tile.level}
        shine={tile.isNew}
        size={ROW_BADGE_SIZE}
        state={tile.state}
      />
      <View style={styles.text}>
        <Text style={styles.name}>{tile.name}</Text>
        <Text style={styles.how}>{row.howToEarn}</Text>
        {tile.progress != null ? (
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round(tile.progress * 100)}%` }]} />
          </View>
        ) : null}
        <Text style={styles.state}>{row.stateLine}</Text>
      </View>
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: 14,
      borderRadius: 22,
      backgroundColor: theme.colors.surface,
    },
    pressed: { opacity: 0.7 },
    text: { flex: 1 },
    name: { color: theme.colors.text, fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
    how: { color: theme.colors.muted, fontSize: fontSize.meta, lineHeight: 18, marginTop: 2 },
    track: {
      height: 5,
      borderRadius: 3,
      backgroundColor: theme.colors.surfaceRaised,
      overflow: 'hidden',
      marginTop: 10,
    },
    fill: { height: '100%', backgroundColor: theme.colors.primary },
    state: {
      color: theme.colors.text,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.medium,
      marginTop: 6,
    },
  });
