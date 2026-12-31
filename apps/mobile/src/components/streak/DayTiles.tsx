import { fontSize, fontWeight } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { Glyph } from '@/components/icons';
import { type Theme, useTheme, useThemedStyles, withAlpha } from '@/theme';
import {
  DAY_TILE_GLYPH_SIZE,
  DAY_TILE_LABEL_LINE_HEIGHT,
  DAY_TILE_METRICS,
  type DayTilesDensity,
} from './day-tile-metrics';
import { streakColor } from './streak-color';

export type DayTile = { label: string; kind: 'done' | 'gap' | 'recovered' };

/** The days of a week as tiles: moved, waiting on a recovery, or recovered. */
export function DayTiles({
  tiles,
  density = 'regular',
}: {
  tiles: readonly DayTile[];
  density?: DayTilesDensity;
}) {
  const theme = useTheme();
  const { colors } = theme;
  const amber = streakColor(theme);
  const styles = useThemedStyles(createStyles);
  const { tileHeight, tileRadius, labelGap } = DAY_TILE_METRICS[density];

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
            <View style={[styles.tile, { height: tileHeight, borderRadius: tileRadius }, fill]}>
              <Glyph
                color={ink}
                name={tile.kind === 'done' ? 'check' : 'recover'}
                size={DAY_TILE_GLYPH_SIZE}
              />
            </View>
            <Text
              style={[
                styles.label,
                density === 'compact' && styles.compactLabel,
                tile.kind !== 'done' && { color: amber },
              ]}
            >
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
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: { color: theme.colors.muted, fontSize: fontSize.meta, fontWeight: fontWeight.medium },
    compactLabel: { lineHeight: DAY_TILE_LABEL_LINE_HEIGHT },
  });
