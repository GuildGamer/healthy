import { fontSize, fontWeight, radii, spacing } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { type Theme, useThemedStyles } from '@/theme';
import { SHARE_DEST_COPY } from './constants/share-copy';

export function ShareSentPill({ visible }: { visible: boolean }) {
  const styles = useThemedStyles(createStyles);

  if (!visible) {
    return null;
  }

  return (
    <View accessibilityLiveRegion="polite" style={styles.pill} testID="share-sent-pill">
      <Text style={styles.label}>{SHARE_DEST_COPY.sent}</Text>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    pill: {
      alignSelf: 'center',
      backgroundColor: theme.colors.surfaceRaised,
      borderRadius: radii.full,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
    },
    label: {
      color: theme.colors.text,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
    },
  });