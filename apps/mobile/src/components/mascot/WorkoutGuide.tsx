import { fontSize, fontWeight, popSpring, spacing, stagger } from '@product/brand';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type CSSStyle,
} from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { Glyph, type GlyphName } from '@/components/icons';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { mixHex, type Theme, useTheme, useThemedStyles, withAlpha } from '@/theme';
import { GoatLoop } from './GoatLoop';
import { type GoatActivity, STEP_LIT_MS, WORKOUT_GUIDE } from './goat-activity';

interface WorkoutGuideProps {
  activity: GoatActivity;
  /** The activity's name, as a heading. Omit where the screen already names it. */
  title?: string;
  testID?: string;
}

const GOAT_WIDTH = 300;
const STAGE_HEIGHT = 226;
// The 3D figure's frame has its mat and room to jump built in, so it is drawn a
// little wider and the stage is tall enough that nothing overlaps what is above.
const FIGURE_WIDTH = 324;
const FIGURE_STAGE_HEIGHT = 276;
const MAT_WIDTH = 262;
const MAT_HEIGHT = 28;
const MAT_EDGE = 4;
const MAT_INSET = 20;
const LAND_MS = 420;
const FADE_MS = 220;
const WORDS_MS = 320;

const COUNTED_GLYPH: Record<'camera' | 'device' | 'none', GlyphName> = {
  camera: 'camera',
  device: 'watch',
  none: 'check',
};

/**
 * How to do a move: the figure (or, for the moves not yet redrawn, the goat)
 * works out on a mat at full speed, while the steps light up one after another,
 * slowly enough to read. The sheet around it stays plain. See WorkoutSheet in
 * the design system.
 */
export function WorkoutGuide({ activity, title, testID }: WorkoutGuideProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, deckCards } = useTheme();
  const isReduceMotionEnabled = useReduceMotion();
  const guide = WORKOUT_GUIDE[activity];
  const tone =
    activity === 'walk'
      ? deckCards.tones.walk
      : activity === 'any_daily'
        ? deckCards.streakTone
        : deckCards.tones.strength;
  const entrance = useEntrance(isReduceMotionEnabled);
  const steps = guide.steps ?? [];
  const isCues = guide.stepsAreCues === true;
  const isFigure = guide.ground === 'baked';
  const litStep = useLitStep(
    activity,
    isReduceMotionEnabled || isCues ? 0 : steps.length,
    guide.stepMs ?? STEP_LIT_MS,
  );
  const stepFade = isReduceMotionEnabled ? undefined : STEP_FADE;
  const textFade = isReduceMotionEnabled ? undefined : TEXT_FADE;

  return (
    <View testID={testID}>
      <View style={[styles.stage, isFigure && styles.stageFigure]}>
        {guide.ground === 'mat' ? (
          <Animated.View style={[styles.mat, entrance.mat]} testID={testID && `${testID}-mat`}>
            <Svg height={MAT_HEIGHT} width={MAT_WIDTH}>
              <Path
                d={`M${MAT_INSET} 0 H${MAT_WIDTH - MAT_INSET} L${MAT_WIDTH} ${MAT_HEIGHT - MAT_EDGE} H0 Z`}
                fill={mixHex(tone, colors.surface, 0.55)}
              />
              <Rect
                fill={mixHex(tone, '#000000', 0.8)}
                height={MAT_EDGE}
                rx={2}
                width={MAT_WIDTH}
                y={MAT_HEIGHT - MAT_EDGE}
              />
            </Svg>
          </Animated.View>
        ) : guide.ground === 'floor' ? (
          <Animated.View style={[styles.floor, entrance.mat]} />
        ) : null}
        <Animated.View
          style={[
            styles.goat,
            activity === 'walk' && styles.goatWalk,
            isFigure && styles.figure,
            entrance.goat,
          ]}
          testID={testID && `${testID}-clip`}
        >
          <GoatLoop activity={activity} onLoad={litStep.start} size="sheet" />
        </Animated.View>
      </View>

      <Animated.View style={entrance.words(0)}>
        {title ? (
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
        ) : null}
        <Text style={styles.why}>{guide.why}</Text>
      </Animated.View>

      <Animated.View style={entrance.words(1)}>
        {guide.paragraph ? <Text style={styles.paragraph}>{guide.paragraph}</Text> : null}
        {steps.length > 0 ? (
          <View accessibilityRole="list" style={styles.steps}>
            {steps.map((step, index) => {
              const isLit = litStep.index === index;
              return (
                <Animated.View
                  key={step}
                  style={[
                    styles.step,
                    steps.length > 3 && styles.stepTight,
                    { backgroundColor: isLit ? withAlpha(tone, 0.12) : withAlpha(tone, 0) },
                    stepFade,
                  ]}
                  testID={testID && `${testID}-step-${index}`}
                >
                  <Animated.View
                    style={[
                      styles.stepNumber,
                      isCues && styles.stepNumberCue,
                      isLit && { backgroundColor: tone, borderColor: tone },
                      stepFade,
                    ]}
                  >
                    <Animated.Text
                      style={[styles.stepNumberText, isLit && { color: colors.surface }, textFade]}
                    >
                      {index + 1}
                    </Animated.Text>
                  </Animated.View>
                  <Animated.Text style={[styles.stepText, isLit && styles.stepTextLit, textFade]}>
                    {step}
                  </Animated.Text>
                </Animated.View>
              );
            })}
          </View>
        ) : null}
        {guide.tip ? <Text style={styles.tip}>{guide.tip}</Text> : null}
      </Animated.View>

      <Animated.View style={[styles.counted, entrance.words(2)]}>
        <Glyph color={tone} name={COUNTED_GLYPH[guide.countedBy]} size={15} strokeWidth={1.8} />
        <Text style={styles.countedText}>{guide.counted}</Text>
      </Animated.View>
    </View>
  );
}

/** The light glides from one step to the next: one beat. */
const STEP_FADE_MS = 469;
const STEP_FADE: CSSStyle = {
  transitionProperty: ['backgroundColor', 'borderColor'],
  transitionDuration: `${STEP_FADE_MS}ms`,
  transitionTimingFunction: 'ease-in-out',
};
const TEXT_FADE: CSSStyle = {
  transitionProperty: 'color',
  transitionDuration: `${STEP_FADE_MS}ms`,
  transitionTimingFunction: 'ease-in-out',
};

/**
 * The step to read now. Goes through them in order, from the first, on its own
 * clock. Starts when the goat does. With no steps to light, nothing ever is.
 */
function useLitStep(activity: GoatActivity, stepCount: number, stepMs: number) {
  const [hasStarted, setHasStarted] = useState(false);
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => {
    setHasStarted(false);
    setIndex(null);
  }, [activity]);

  useEffect(() => {
    if (stepCount === 0 || !hasStarted) {
      setIndex(null);
      return;
    }
    setIndex(0);
    const timer = setInterval(
      () => setIndex((current) => ((current ?? -1) + 1) % stepCount),
      stepMs,
    );
    return () => clearInterval(timer);
  }, [hasStarted, stepCount, stepMs]);

  return { index, start: () => setHasStarted(true) };
}

/**
 * The opening: the goat pops in on the pop spring, the mat unrolls under him
 * and bumps when he lands, then the words come in a quarter beat apart.
 * Reduce Motion: everything fades in.
 */
function useEntrance(isReduceMotionEnabled: boolean) {
  const goat = useSharedValue(0);
  const mat = useSharedValue(0);
  const bump = useSharedValue(1);
  const word0 = useSharedValue(0);
  const word1 = useSharedValue(0);
  const word2 = useSharedValue(0);
  const words = [word0, word1, word2];

  useEffect(() => {
    if (isReduceMotionEnabled) {
      const fade = { duration: FADE_MS };
      goat.value = withTiming(1, fade);
      mat.value = withTiming(1, fade);
      words.forEach((word) => {
        word.value = withTiming(1, fade);
      });
      return;
    }
    goat.value = withDelay(60, withSpring(1, popSpring));
    mat.value = withDelay(160, withSpring(1, popSpring));
    bump.value = withDelay(
      60 + LAND_MS,
      withSequence(withTiming(0.86, { duration: 80 }), withTiming(1, { duration: 154 })),
    );
    words.forEach((word, index) => {
      word.value = withDelay(
        300 + stagger * index,
        withTiming(1, { duration: WORDS_MS, easing: Easing.out(Easing.cubic) }),
      );
    });
    // The shared values are stable; run once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReduceMotionEnabled]);

  const goatStyle = useAnimatedStyle(() =>
    isReduceMotionEnabled
      ? { opacity: goat.value }
      : {
          opacity: Math.min(1, goat.value * 2),
          transform: [{ translateY: (1 - goat.value) * -40 }, { scale: 0.4 + goat.value * 0.6 }],
        },
  );
  const matStyle = useAnimatedStyle(() =>
    isReduceMotionEnabled
      ? { opacity: mat.value }
      : {
          opacity: Math.min(1, mat.value * 2),
          transform: [
            { scaleX: (0.2 + mat.value * 0.8) * (1 + (1 - bump.value) * 0.2) },
            { scaleY: bump.value },
          ],
        },
  );
  const words0 = useAnimatedStyle(() => ({
    opacity: word0.value,
    transform: [{ translateY: (1 - word0.value) * 10 }],
  }));
  const words1 = useAnimatedStyle(() => ({
    opacity: word1.value,
    transform: [{ translateY: (1 - word1.value) * 10 }],
  }));
  const words2 = useAnimatedStyle(() => ({
    opacity: word2.value,
    transform: [{ translateY: (1 - word2.value) * 10 }],
  }));
  const wordStyles = [words0, words1, words2] as const;

  return { goat: goatStyle, mat: matStyle, words: (index: 0 | 1 | 2) => wordStyles[index] };
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    stage: {
      height: STAGE_HEIGHT,
      marginTop: spacing.sm,
    },
    stageFigure: {
      height: FIGURE_STAGE_HEIGHT,
    },
    mat: {
      position: 'absolute',
      bottom: 10,
      left: '50%',
      marginLeft: -MAT_WIDTH / 2,
      width: MAT_WIDTH,
      height: MAT_HEIGHT,
      transformOrigin: 'bottom',
    },
    floor: {
      position: 'absolute',
      bottom: 14,
      left: 24,
      right: 24,
      height: StyleSheet.hairlineWidth,
      backgroundColor: theme.colors.border,
    },
    goat: {
      position: 'absolute',
      bottom: 18,
      width: GOAT_WIDTH,
      left: '50%',
      // The baked frame sits a touch right of the figure, so pull him back over the mat.
      marginLeft: -GOAT_WIDTH / 2 - 7,
    },
    goatWalk: {
      marginLeft: -GOAT_WIDTH / 2 + 11,
    },
    figure: {
      bottom: -4,
      width: FIGURE_WIDTH,
      marginLeft: -FIGURE_WIDTH / 2,
    },
    title: {
      color: theme.colors.text,
      fontSize: 30,
      fontWeight: fontWeight.semibold,
      letterSpacing: -1,
      lineHeight: 34,
      marginTop: spacing.md,
    },
    why: {
      color: theme.colors.muted,
      fontSize: fontSize.sm,
      lineHeight: 20,
      marginTop: spacing.xs,
      maxWidth: 280,
    },
    paragraph: {
      color: theme.colors.text,
      fontSize: fontSize.row,
      lineHeight: 22,
      marginTop: spacing.md,
    },
    steps: {
      marginTop: spacing.md,
      marginHorizontal: -10,
      gap: 2,
    },
    step: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 8,
      paddingHorizontal: 10,
      borderRadius: 14,
    },
    stepTight: {
      paddingVertical: 5,
    },
    stepNumber: {
      width: 26,
      height: 26,
      borderRadius: 13,
      borderWidth: 1.5,
      borderColor: theme.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepNumberCue: {
      borderStyle: 'dashed',
    },
    stepNumberText: {
      color: theme.colors.muted,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.bold,
    },
    stepText: {
      flex: 1,
      color: theme.colors.muted,
      fontSize: fontSize.row,
      lineHeight: 20,
    },
    stepTextLit: {
      color: theme.colors.text,
    },
    tip: {
      color: theme.colors.muted,
      fontSize: fontSize.sm,
      lineHeight: 20,
      marginTop: spacing.sm,
    },
    counted: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      marginTop: spacing.md,
    },
    countedText: {
      color: theme.colors.muted,
      fontSize: fontSize.meta,
    },
  });
