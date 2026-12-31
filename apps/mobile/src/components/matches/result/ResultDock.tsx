import { radii } from '@product/brand';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glyph, type GlyphName } from '@/components/icons';
import { DOCK_BUTTON_SIZE, DOCK_MIN_FOOT, RESULT_GUTTER } from './constants';

/** One main button; anything beside it is a quiet icon. */
export function ResultDock({ notice, children }: { notice?: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.dock, { paddingBottom: Math.max(insets.bottom, DOCK_MIN_FOOT) }]}>
      {notice}
      <View style={styles.row}>{children}</View>
    </View>
  );
}

interface ResultIconButtonProps {
  glyph: GlyphName;
  label: string;
  fill: string;
  ink: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}

export function ResultIconButton({
  glyph,
  label,
  fill,
  ink,
  onPress,
  disabled = false,
  testID,
}: ResultIconButtonProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.icon,
        { backgroundColor: fill, opacity: pressed || disabled ? 0.7 : 1 },
      ]}
      testID={testID}
    >
      <Glyph color={ink} name={glyph} size={22} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: 10,
    paddingHorizontal: RESULT_GUTTER,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  icon: {
    width: 58,
    height: DOCK_BUTTON_SIZE,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
