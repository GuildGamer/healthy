import { fontSize, fontWeight, lineHeight, spacing } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { Glyph } from '@/components/icons';
import { type Theme, useTheme, useThemedStyles, withAlpha } from '@/theme';
import { streakColor } from './streak-color';

export type DayTile = { label: string; kind: 'done' | 'gap' | 'recovered' };

/** The days of a week as tiles: moved, waiting on a recovery, or recovered. */
export function DayTiles({
  tiles,
  height = 84,
  labelGap = spacing.sm,
}: {
  tiles: readonly DayTile[];
  height?: number;
  /** Tighter on the week-done card, where the deck height is fixed. */
  labelGap?: number;
}) {
  const theme = useTheme();
  const { colors } = theme;
  const amber = streakColor(theme);
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.row}>
      {tiles.map((tile, index) => {
        const fill =
          tile.kind === 'done'
            ? { backgroundColor: colors.primary }
            : tile.kind === 'recovered'
              ? { backgroundColor: amber }
              : {
                  backgroundColor: withAlpha(amber, 0.14),
                  borderWidth: 2,
                  borderStyle: 'dashed' as const,
                  borderColor: amber,
                };
        const ink =
          tile.kind === 'done'
            ? colors.onPrimary
            : tile.kind === 'recovered'
              ? colors.background
              : amber;

        return (
          <View key={index} style={[styles.column, { gap: labelGap }]}>
            <View style={[styles.tile, { height }, fill]}>
              <Glyph color={ink} name={tile.kind === 'done' ? 'check' : 'recover'} size={25} />
            </View>
            <Text style={[styles.label, tile.kind !== 'done' && { color: amber }]}>
              {tile.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: 10 },
    column: { flex: 1, alignItems: 'center' },
    tile: {
      alignSelf: 'stretch',
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: {
      color: theme.colors.muted,
      fontSize: fontSize.meta,
      lineHeight: lineHeight.meta,
      fontWeight: fontWeight.medium,
    },
  });
