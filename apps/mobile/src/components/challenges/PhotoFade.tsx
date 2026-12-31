import { photoCardInk } from '@product/brand';
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { PHOTO_FADE_STOPS } from './photo-fade-stops';

/**
 * Darkens the foot of a photo card so the type on it stays readable. One real
 * gradient over the whole card: stacked strips show as bands on a plain wall,
 * and a shorter layer can show a seam at its edge.
 */
export function PhotoFade({ width, height }: { width: number; height: number }) {
  const id = `photo-fade${useId().replace(/:/g, '')}`;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="photo-fade">
      <Svg height={height} width={width}>
        <Defs>
          <LinearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            {PHOTO_FADE_STOPS.map(({ offset, opacity }) => (
              <Stop
                key={offset}
                offset={offset}
                stopColor={photoCardInk.fade}
                stopOpacity={opacity}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect fill={`url(#${id})`} height={height} width={width} />
      </Svg>
    </View>
  );
}
