import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { BEAT_MS } from '@product/brand';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { useTheme } from '@/theme';
import { GOAT_WORRIED_BODY, GOAT_WORRIED_BODY_ASPECT } from './goat-heads';

/** The stage's height inside the card; the goat's horns rise over the card's top edge. */
export const WORRIED_STAGE_HEIGHT = 200;
const GOAT_WIDTH = 190;
const GOAT_HEIGHT = GOAT_WIDTH / GOAT_WORRIED_BODY_ASPECT;
const FLOOR_WIDTH = 170;
const FLOOR_HEIGHT = 22;
/** One slow sway: left, centre, right, centre over four beats. */
const SWAY_MS = BEAT_MS * 8;
const SHADE = '#05070D';

/**
 * The worried goat standing on a soft floor, for the Load failed card.
 *
 * He sways slowly from his feet. His shadow is drawn on the floor, not in his
 * image, so it stays put: a contact patch under each shoe, and a soft body
 * shadow that leans a little with him. Light comes from the upper left, so
 * shadows fall slightly right. With Reduce Motion he stands still.
 */
export function WorriedGoatStage({ testID }: { testID?: string }) {
  const { colors, scheme } = useTheme();
  const isReduceMotionEnabled = useReduceMotion();
  const sway = useSharedValue(0);
  const night = scheme === 'dark';

  useEffect(() => {
    if (isReduceMotionEnabled) {
      sway.value = 0;
      return;
    }
    sway.value = withRepeat(withTiming(1, { duration: SWAY_MS, easing: Easing.linear }), -1, false);
  }, [isReduceMotionEnabled, sway]);

  const goatStyle = useAnimatedStyle(() => {
    const a = Math.sin(sway.value * Math.PI * 2);
    return {
      transform: [{ rotate: `${-2 * a}deg` }, { scaleY: 1 - 0.01 * Math.abs(a) }],
    };
  });
  const leanStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -3 * Math.sin(sway.value * Math.PI * 2) }],
  }));

  const body = night ? 0.5 : 0.2;
  const foot = night ? 0.85 : 0.42;

  return (
    <View pointerEvents="none" style={styles.stage} testID={testID}>
      {/* The floor and a contact patch under each shoe; x 100 is the stage's centre, y 40 its bottom. */}
      <Svg height={40} style={styles.floor} width={200}>
        <Defs>
          <RadialGradient cx="50%" cy="50%" id="worried-shade" r="50%">
            <Stop offset="0" stopColor={SHADE} stopOpacity={1} />
            <Stop offset="0.55" stopColor={SHADE} stopOpacity={0.75} />
            <Stop offset="1" stopColor={SHADE} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse
          cx={104}
          cy={17}
          fill={colors.surfaceRaised}
          rx={FLOOR_WIDTH / 2}
          ry={FLOOR_HEIGHT / 2}
        />
        <Ellipse cx={87} cy={22} fill="url(#worried-shade)" opacity={foot} rx={29} ry={4} />
        <Ellipse cx={133} cy={22} fill="url(#worried-shade)" opacity={foot} rx={29} ry={4} />
      </Svg>
      <Animated.View style={[styles.bodyShade, leanStyle]}>
        <Svg height={16} width={124}>
          <Defs>
            <RadialGradient cx="50%" cy="50%" id="worried-body-shade" r="50%">
              <Stop offset="0" stopColor={SHADE} stopOpacity={1} />
              <Stop offset="0.55" stopColor={SHADE} stopOpacity={0.75} />
              <Stop offset="1" stopColor={SHADE} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={62} cy={8} fill="url(#worried-body-shade)" opacity={body} rx={62} ry={8} />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.goat, goatStyle]}>
        <Image accessibilityElementsHidden source={GOAT_WORRIED_BODY} style={styles.fill} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    height: WORRIED_STAGE_HEIGHT,
  },
  floor: {
    position: 'absolute',
    bottom: 0,
    left: '50%',
    marginLeft: -100,
  },
  bodyShade: {
    position: 'absolute',
    bottom: 11,
    left: '50%',
    marginLeft: -49,
  },
  goat: {
    position: 'absolute',
    bottom: 20,
    left: '50%',
    marginLeft: -GOAT_WIDTH / 2,
    width: GOAT_WIDTH,
    height: GOAT_HEIGHT,
    transformOrigin: '50% 100%',
  },
  fill: {
    width: '100%',
    height: '100%',
  },
});
