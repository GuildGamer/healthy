import { fontSize, fontWeight } from '@product/brand';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type Theme, useThemedStyles } from '@/theme';
import { SHARE_PAGE_COPY } from './constants/share-copy';
import type { SetSharePage } from './set-share-layout';

/** What each card is called, under the cards. Tap one to go to it. */
export function SharePageNames({
  pages,
  active,
  onSelect,
}: {
  pages: readonly SetSharePage[];
  active: SetSharePage;
  onSelect: (page: SetSharePage) => void;
}) {
  const styles = useThemedStyles(createStyles);

  return (
    <View accessibilityRole="tablist" style={styles.row}>
      {pages.map((page) => (
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: page === active }}
          key={page}
          onPress={() => onSelect(page)}
          style={[styles.tab, pages.length > 3 ? styles.tabTight : null]}
          testID={`share-page-name-${page}`}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            numberOfLines={1}
            style={[styles.name, page === active ? styles.nameOn : null]}
          >
            {SHARE_PAGE_COPY[page]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      justifyContent: 'center',
    },
    tab: {
      height: 44,
      flexShrink: 1,
      justifyContent: 'center',
      paddingHorizontal: 14,
    },
    tabTight: {
      paddingHorizontal: 10,
    },
    name: {
      color: theme.colors.muted,
      fontSize: fontSize.row,
      fontWeight: fontWeight.semibold,
    },
    nameOn: {
      color: theme.colors.text,
    },
  });
