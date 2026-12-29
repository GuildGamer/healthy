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

  // Android's GL surface cannot change size, so the first layout stands.
  function keepFirstSize({ nativeEvent: { layout } }: LayoutChangeEvent) {
    if (layout.width > 0 && layout.height > 0) {
      setSize((current) => current ?? { width: layout.width, height: layout.height });
    }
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
      onLayout={keepFirstSize}
      pointerEvents="none"
      style={styles.stage}
      testID="athlete-stage"
    >
      {size ? <GLView onContextCreate={prepare} style={size} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    ...StyleSheet.absoluteFillObject,
  },
});
