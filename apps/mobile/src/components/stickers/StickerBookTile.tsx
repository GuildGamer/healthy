import { fontSize, fontWeight } from '@product/brand';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import type { BookTile } from './book-content';
import { STICKER_BOOK_SIZE } from './constants';
import { Sticker } from './Sticker';

interface StickerBookTileProps {
  tile: BookTile;
  onPress: () => void;
}

/** One cell of the book: the sticker, its name, and where you stand. */
export function StickerBookTile({ tile, onPress }: StickerBookTileProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const visual = tile.visual ?? { shape: tile.shape, tone: 'amber' as const, art: 'thumb' as const };

  return (
    <Pressable
      accessibilityLabel={tile.accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed ? styles.pressed : null]}
      testID={`sticker-tile-${tile.key}`}
    >
      <Sticker
        contestMetric={tile.contestMetric ?? undefined}
        level={tile.level}
        shine={tile.isNew}
        size={STICKER_BOOK_SIZE}
        state={tile.state}
        sticker={visual}
      />
      <View style={styles.nameRow}>
        <Text numberOfLines={1} style={styles.name}>
          {tile.name || ' '}
        </Text>
        {tile.isNew ? <View style={[styles.dot, { backgroundColor: theme.colors.primary }]} /> : null}
      </View>
      <Text style={styles.meta}>{tile.stateLine}</Text>
      {tile.progress != null ? (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round(tile.progress * 100)}%` }]} />
        </View>
      ) : null}
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    tile: {
      flex: 1,
      alignItems: 'center',
      maxWidth: '33.33%',
    },
    pressed: {
      opacity: 0.7,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 6,
      maxWidth: '100%',
      paddingHorizontal: 2,
    },
    name: {
      color: theme.colors.text,
      fontSize: 13,
      fontWeight: fontWeight.semibold,
      letterSpacing: -0.1,
      lineHeight: 17,
      flexShrink: 1,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      marginLeft: 5,
    },
    meta: {
      marginTop: 2,
      color: theme.colors.muted,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.medium,
      lineHeight: 15,
    },
    track: {
      width: 56,
      height: 3,
      borderRadius: 2,
      backgroundColor: theme.colors.border,
      overflow: 'hidden',
      marginTop: 5,
    },
    fill: {
      height: '100%',
      backgroundColor: theme.colors.muted,
    },
  });
