import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export const FADE_HEIGHT = 150;

/** The foot of a block melting into the page. Drawn once at full width; the block crops it. */
export function StageFade({ color, width }: { color: string; width: number }) {
  const id = `fade${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View pointerEvents="none" style={styles.fade}>
      <Svg height={FADE_HEIGHT} width={width}>
        <Defs>
          <LinearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity="0" />
            <Stop offset="1" stopColor={color} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect fill={`url(#${id})`} height={FADE_HEIGHT} width={width} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fade: {
    position: 'absolute',
    left: 0,
    bottom: 0,
  },
});
