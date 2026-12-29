import { fontWeight } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { initialsFor } from '@/components/profile/ProfileAvatar';
import { type Theme, useThemedStyles } from '@/theme';

/** An initial and never a photo: this board shows public names, not people. */
export function LeaderboardFace({
  name,
  size,
  isYou = false,
  ringColor,
}: {
  name: string;
  size: number;
  isYou?: boolean;
  ringColor?: string;
}) {
  const styles = useThemedStyles(createStyles);

  return (
    <View
      style={[
        styles.face,
        { width: size, height: size, borderRadius: size / 2 },
        isYou ? styles.you : null,
        ringColor ? { borderWidth: 3, borderColor: ringColor } : null,
      ]}
    >
      <Text
        allowFontScaling={false}
        style={[styles.initial, { fontSize: size * 0.36 }, isYou ? styles.youInitial : null]}
      >
        {initialsFor(name).slice(0, 1)}
      </Text>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    face: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.deckCards.hasToneRail
        ? theme.colors.surface
        : theme.colors.surfaceRaised,
    },
    you: {
      backgroundColor: theme.colors.primary,
    },
    initial: {
      color: theme.colors.text,
      fontWeight: fontWeight.semibold,
    },
    youInitial: {
      color: theme.colors.onPrimary,
    },
  });
