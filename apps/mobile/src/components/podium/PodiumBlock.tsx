import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Polygon, Rect, Stop } from 'react-native-svg';
import { displayFontFamily } from '@/lib/fonts';
import { useTheme } from '@/theme';
import type { PodiumColor } from './podium-colors';
import type { PodiumSide } from './podium-layout';

const TOP_HEIGHT = 26;
const SEAM = 2;
const SOLID_SHARE = 0.42;
const SLANT = { left: [0.16, 0], middle: [0.11, 0.11], right: [0, 0.16] } as const;

interface PodiumBlockProps {
  place: number;
  color: PodiumColor;
  side: PodiumSide;
  width: number;
  frontHeight: number;
  isFirst: boolean;
}

/** One step: a lighter top seen from the front, and a face that fades into the page. */
export function PodiumBlock({ place, color, side, width, frontHeight, isFirst }: PodiumBlockProps) {
  const { colors } = useTheme();
  const id = `block${useId().replace(/:/g, '')}`;
  const [slantLeft, slantRight] = SLANT[side];
  const top = `${width * slantLeft},0 ${width * (1 - slantRight)},0 ${width},${TOP_HEIGHT} 0,${TOP_HEIGHT}`;
  const frontTop = TOP_HEIGHT + SEAM;

  return (
    <View style={{ width, height: frontTop + frontHeight }}>
      <Svg height={frontTop + frontHeight} width={width}>
        <Defs>
          <LinearGradient id={`${id}t`} x1="0" x2="0" y1="0" y2="1">
            <Stop offset="0" stopColor={color.top} stopOpacity="0.25" />
            <Stop offset="1" stopColor={color.top} stopOpacity="1" />
          </LinearGradient>
          <LinearGradient id={`${id}f`} x1="0" x2="0" y1="0" y2="1">
            <Stop offset="0" stopColor={color.front} stopOpacity="1" />
            <Stop offset={SOLID_SHARE} stopColor={color.front} stopOpacity="1" />
            <Stop offset="1" stopColor={color.front} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        {/* The page colour underneath keeps the rays out of the fade. */}
        <Polygon fill={colors.background} points={top} />
        <Polygon fill={`url(#${id}t)`} points={top} />
        <Rect fill={colors.background} height={frontHeight} width={width} y={frontTop} />
        <Rect fill={`url(#${id}f)`} height={frontHeight} width={width} y={frontTop} />
      </Svg>
      <Text
        allowFontScaling={false}
        style={[styles.place, isFirst ? styles.first : null, { color: color.ink }]}
      >
        {place}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  place: {
    position: 'absolute',
    top: TOP_HEIGHT + SEAM + 14,
    left: 0,
    right: 0,
    fontFamily: displayFontFamily,
    fontSize: 44,
    lineHeight: 46,
    textAlign: 'center',
  },
  first: {
    fontSize: 60,
    lineHeight: 62,
  },
});
