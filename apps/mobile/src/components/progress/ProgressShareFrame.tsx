import { fontSize, fontWeight, spacing } from '@product/brand';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SHARE_COPY } from '@/components/challenges/constants/doing-copy';
import { DeckNavButton } from '@/components/deck';
import { ScreenLoader } from '@/components/feedback';
import { SHARE_PAGE_MARGIN } from '@/components/share';
import { goBackOrHome } from '@/lib/go-back';
import { type Theme, useThemedStyles } from '@/theme';

/** The share page around a total or a recap: the way out, then loading, the cards or the reason. */
export function ProgressShareFrame({
  isLoading,
  failed,
  children,
  testID,
}: {
  isLoading: boolean;
  /** Shown when there is nothing to share. */
  failed: string;
  /** The pager, once the numbers are in. */
  children: ReactNode;
  testID: string;
}) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.md },
      ]}
      testID={`${testID}-screen`}
    >
      <View style={styles.nav}>
        <DeckNavButton
          accessibilityLabel={SHARE_COPY.close}
          glyph="close"
          onPress={() => goBackOrHome()}
          testID={`${testID}-close`}
        />
        <Text style={styles.navTitle}>{SHARE_COPY.title}</Text>
        <View style={styles.navSpacer} />
      </View>
      {children ?? (isLoading ? <ScreenLoader /> : <Text style={styles.failed}>{failed}</Text>)}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    nav: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.lg,
      paddingHorizontal: SHARE_PAGE_MARGIN,
    },
    navTitle: {
      color: theme.colors.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },
    navSpacer: {
      width: 40,
    },
    failed: {
      marginTop: spacing.xl,
      paddingHorizontal: SHARE_PAGE_MARGIN,
      color: theme.colors.muted,
      fontSize: fontSize.sm,
    },
  });
