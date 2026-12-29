import { fontSize, fontWeight, lineHeight } from '@product/brand';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { type Theme, useThemedStyles } from '@/theme';
import { DeckNavButton } from './DeckNavButton';

const NAV_HEIGHT = 40;

interface DeckPageNavProps {
  title?: string;
  /** A muted line under the title, which then sits centred on the page. */
  subtitle?: string;
  onBack: () => void;
  /** A page that closes rather than goes back, such as a sheet-like flow, shows a cross. */
  isClose?: boolean;
  /** A round button on the right, such as +. */
  right?: ReactNode;
  testID?: string;
}

/** The top of a pushed page: a round way back, and what the page is. */
export function DeckPageNav({
  title = '',
  subtitle,
  onBack,
  isClose = false,
  right = null,
  testID,
}: DeckPageNavProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.row} testID={testID}>
      <DeckNavButton
        accessibilityLabel={isClose ? 'Close' : 'Back'}
        glyph={isClose ? 'close' : 'back'}
        onPage
        onPress={onBack}
        testID="page-back"
      />
      {subtitle ? null : (
        <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
          {title}
        </Text>
      )}
      <View style={styles.side}>{right}</View>
      {subtitle ? (
        <View pointerEvents="none" style={styles.stacked}>
          <Text
            accessibilityRole="header"
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.2}
            minimumFontScale={0.7}
            numberOfLines={1}
            style={styles.stackedTitle}
          >
            {title}
          </Text>
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      height: NAV_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    title: {
      flex: 1,
      color: theme.colors.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
      textAlign: 'center',
    },
    stacked: {
      position: 'absolute',
      // Clears two round buttons on either side, so the title stays centred.
      left: NAV_HEIGHT * 2 + 12,
      right: NAV_HEIGHT * 2 + 12,
      alignItems: 'center',
    },
    stackedTitle: {
      color: theme.colors.text,
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
      letterSpacing: -0.3,
      lineHeight: lineHeight.lg,
    },
    subtitle: {
      color: theme.colors.muted,
      fontSize: fontSize.meta,
      lineHeight: lineHeight.meta,
    },
    side: {
      minWidth: NAV_HEIGHT,
      alignItems: 'flex-end',
    },
  });
