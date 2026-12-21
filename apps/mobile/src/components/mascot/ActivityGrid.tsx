import { fontSize, fontWeight, radii, spacing } from '@product/brand';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type Theme, useThemedStyles } from '@/theme';
import { GoatLoop } from './GoatLoop';
import { type GoatActivity, WORKOUT_GUIDE_COPY } from './goat-activity';

export interface ActivityGridItem {
  activity: GoatActivity;
  title: string;
  /** Read out with the title, such as how it is counted. */
  hint: string;
  isDisabled?: boolean;
}

interface ActivityGridProps {
  items: readonly ActivityGridItem[];
  selected: GoatActivity | null;
  onSelect: (activity: GoatActivity) => void;
  /** Opens how to do it and why it helps. */
  onInfo: (activity: GoatActivity) => void;
  testID?: string;
}

const COLUMNS = 3;
const GAP = 10;
const INFO_SIZE = 24;

/** Activities as a three-column grid, each with the goat doing it. A tap picks; the i explains. */
export function ActivityGrid({ items, selected, onSelect, onInfo, testID }: ActivityGridProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View accessibilityRole="radiogroup" style={styles.grid} testID={testID}>
      {items.map((item) => {
        const isSelected = item.activity === selected;
        return (
          <View key={item.activity} style={styles.cell}>
            <Pressable
              accessibilityHint={item.hint}
              accessibilityLabel={item.title}
              accessibilityRole="radio"
              accessibilityState={{
                selected: isSelected,
                checked: isSelected,
                disabled: item.isDisabled,
              }}
              disabled={item.isDisabled}
              onPress={() => onSelect(item.activity)}
              style={({ pressed }) => [
                styles.tile,
                isSelected ? styles.selected : null,
                item.isDisabled ? styles.disabled : null,
                pressed ? styles.pressed : null,
              ]}
              testID={`activity-tile-${item.activity}`}
            >
              <GoatLoop activity={item.activity} size="tile" />
              <Text numberOfLines={2} style={styles.title}>
                {item.title}
              </Text>
              {isSelected ? (
                <View style={styles.tick}>
                  <Text style={styles.tickMark}>✓</Text>
                </View>
              ) : null}
            </Pressable>
            <Pressable
              accessibilityHint={WORKOUT_GUIDE_COPY.infoHint}
              accessibilityLabel={WORKOUT_GUIDE_COPY.infoLabel(item.title)}
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => onInfo(item.activity)}
              style={styles.info}
              testID={`activity-info-${item.activity}`}
            >
              <Text style={styles.infoMark}>i</Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: GAP,
      marginTop: spacing.sm,
    },
    cell: {
      // three across with the gap between; a short last row stays left-aligned
      width: `${Math.floor(1000 / COLUMNS - 25) / 10}%`,
    },
    tile: {
      alignItems: 'center',
      paddingTop: spacing.xs,
      paddingBottom: spacing.sm + 2,
      paddingHorizontal: 6,
      borderRadius: radii.lg,
      borderWidth: 2,
      borderColor: 'transparent',
      backgroundColor: theme.colors.surfaceRaised,
    },
    selected: {
      borderColor: theme.colors.accent,
      backgroundColor: theme.colors.accentSurface,
    },
    disabled: {
      opacity: 0.45,
    },
    pressed: {
      transform: [{ scale: 0.97 }],
    },
    title: {
      color: theme.colors.text,
      fontSize: fontSize.row,
      fontWeight: fontWeight.semibold,
      lineHeight: 19,
      textAlign: 'center',
      marginTop: 2,
    },
    tick: {
      position: 'absolute',
      top: 7,
      right: 7,
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.accent,
    },
    tickMark: {
      color: theme.colors.onAccent,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.bold,
    },
    info: {
      position: 'absolute',
      top: 7,
      left: 7,
      width: INFO_SIZE,
      height: INFO_SIZE,
      borderRadius: INFO_SIZE / 2,
      borderWidth: 1.5,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    infoMark: {
      color: theme.colors.muted,
      fontSize: fontSize.sm,
      fontStyle: 'italic',
      fontWeight: fontWeight.bold,
      fontFamily: 'Georgia',
    },
  });
