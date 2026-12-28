import { fontSize, fontWeight } from '@product/brand';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import type { BookTile } from './book-content';
import { BADGE_BOOK_SIZE } from './constants';
import { Badge } from './Badge';

interface BadgeBookTileProps {
  tile: BookTile;
  onPress: () => void;
}

/** One cell of the book: the badge, its name, and where you stand. */
export function BadgeBookTile({ tile, onPress }: BadgeBookTileProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      accessibilityLabel={tile.accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed ? styles.pressed : null]}
      testID={`badge-tile-${tile.key}`}
    >
      <Badge
        badge={tile.visual}
        count={tile.count}
        level={tile.level}
        shine={tile.isNew}
        size={BADGE_BOOK_SIZE}
        state={tile.state}
      />
      <View style={styles.nameRow}>
        <Text numberOfLines={2} style={styles.name}>
          {tile.name || ' '}
        </Text>
        {tile.isNew ? (
          <View style={[styles.dot, { backgroundColor: theme.colors.primary }]} />
        ) : null}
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
      width: '33.333%',
      alignItems: 'center',
      paddingHorizontal: 4,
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
