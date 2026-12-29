import { palettes } from '@product/brand';
import { type ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import { useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';
import {
  type AthletePalette,
  type AthleteRenderer,
  createAthleteRenderer,
} from './athlete-renderer';
import { useAthleteLoop } from './use-athlete-loop';

const PALETTES: Record<'dark' | 'light', AthletePalette> = {
  dark: {
    shade: '#2A3752',
    light: palettes.dark.text,
    floor: '#5A6B8C',
    accent: palettes.dark.accent,
    shadeOpacity: 0.34,
  },
  light: {
    shade: '#A9B1BF',
    light: palettes.light.text,
    floor: '#8D99AC',
    accent: palettes.light.accent,
    shadeOpacity: 0.42,
  },
};

interface AthleteStageProps {
  /** Turning this off sends him away as dust; turning it on brings him back. */
  isPresent: boolean;
  /** Points at the top kept clear for the wordmark. */
  headroom: number;
  /** The phone's graphics could not run the scene. */
  onUnavailable: () => void;
}

/** An athlete drawn in contour lines, working through one set after another in empty space. */
export default function AthleteStage({ isPresent, headroom, onUnavailable }: AthleteStageProps) {
  const { scheme } = useTheme();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [renderer, setRenderer] = useState<AthleteRenderer | null>(null);
  useAthleteLoop({ renderer, palette: PALETTES[scheme], isPresent });

  // The first layout can come before the safe area is known, and be too tall.
  function fitTo({ nativeEvent: { layout } }: LayoutChangeEvent) {
    const { width, height } = layout;
    if (width <= 0 || height <= 0 || (size?.width === width && size.height === height)) {
      return;
    }
    setRenderer(null);
    setSize({ width, height });
  }

  // Android also drops the surface while another screen covers this one, and
  // hands over a new one on the way back.
  function prepare(gl: ExpoWebGLRenderingContext) {
    if (!size) {
      return;
    }
    try {
      setRenderer(createAthleteRenderer(gl, { ...size, headroom }));
    } catch (error) {
      console.warn('The first screen athlete could not be drawn', error);
      onUnavailable();
    }
  }

  return (
    <View
      accessibilityLabel="An athlete doing squats, push-ups and a jump"
      accessibilityRole="image"
      accessible
      onLayout={fitTo}
      pointerEvents="none"
      style={styles.stage}
      testID="athlete-stage"
    >
      {/* Android's GL surface cannot change size, so a new size gets a new one. */}
      {size ? (
        <GLView key={`${size.width}x${size.height}`} onContextCreate={prepare} style={size} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    ...StyleSheet.absoluteFillObject,
  },
});
