import { fontSize, fontWeight, lineHeight, radii } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { ordinal } from '@/components/home/today-labels';
import { displayFontFamily } from '@/lib/fonts';
import { type Theme, useThemedStyles } from '@/theme';
import { GroupFace } from '../GroupFace';
import { displayNameFor } from '../group-today';
import { MAX_TEXT_SCALE } from './constants';
import {
  blockOffset,
  joltOffset,
  leapPose,
  type PodiumTimes,
  riseMs,
  tossPose,
} from './landing-motion';
import { FACE_BASE, LABEL_HEIGHT, NUMERAL_BASE, type StagePerson } from './stage-poses';
import { StageFade } from './StageFade';

/** Room for the face and label above a block that starts below the screen. */
const OUT_OF_SIGHT = 200;
const SEAM = 2;
const YOU_LABEL_HEIGHT = 42;
const LABEL_WIDTH = 132;

interface StageBlockProps {
  person: StagePerson;
  /** 0 on the podium, 1 once your own block has the middle. */
  move: SharedValue<number>;
  /** Milliseconds since the podium began, and since the tap that moved it. */
  entrance: SharedValue<number>;
  sinceTap: SharedValue<number>;
  times: PodiumTimes;
  moveMs: number;
  floor: number;
  stageWidth: number;
  stageHeight: number;
  /** The page's colour on the podium, and on your own step. */
  pageColors: readonly [string, string];
  subtextColors: readonly [string, string];
  scoreLabel: string;
  gapLabel: string;
  isStill: boolean;
  /** Your block is about to fill the page, so your face steps out of its way. */
  isMakingRoom: boolean;
  /** An early tap: everyone is already up. */
  hasArrived: boolean;
}

/** One person on their block, wherever the move has got to. */
export function StageBlock({
  person,
  move,
  entrance,
  sinceTap,
  times,
  moveMs,
  floor,
  stageWidth,
  stageHeight,
  pageColors,
  subtextColors,
  scoreLabel,
  gapLabel,
  isStill,
  isMakingRoom,
  hasArrived,
}: StageBlockProps) {
  const styles = useThemedStyles(createStyles);
  const { standing, podium: a, place: b, podiumPlace, role } = person;
  const isYou = role === 'you';
  const isWinner = podiumPlace === 1;
  const start = podiumPlace ? times.start[podiumPlace] : 0;
  const { hit } = times;
  const drop = stageHeight - a.top + OUT_OF_SIGHT;
  const labelEnd = isYou ? YOU_LABEL_HEIGHT : LABEL_HEIGHT;

  const column = useAnimatedStyle(() => ({
    left: interpolate(move.value, [0, 1], [a.x, b.x]),
    top: interpolate(move.value, [0, 1], [a.top, b.top]),
    width: interpolate(move.value, [0, 1], [a.width, b.width]),
    transform: [
      {
        translateY:
          podiumPlace && !isStill
            ? blockOffset(entrance.value - start, podiumPlace, drop) +
              (isWinner ? 0 : joltOffset(entrance.value - hit))
            : 0,
      },
    ],
  }));
  // Thrown as the block stops; knocked again by the winner; your own hop on the way to your step.
  const thrown = useAnimatedStyle(() => {
    if (isStill) {
      return {};
    }

    const now = entrance.value;
    const pose = hasArrived
      ? leapPose(sinceTap.value, isYou ? moveMs : 0)
      : isWinner
        ? tossPose(now - hit, isYou ? 96 : 74, times.land - hit, 720)
        : podiumPlace && now < hit
          ? tossPose(now - start - riseMs(podiumPlace), 30, 374)
          : tossPose(now - hit - 40, 20, 343);
    return {
      transform: [
        { perspective: 900 },
        { translateY: pose.y / a.face },
        { scaleX: pose.scaleX },
        { scaleY: pose.scaleY },
        { rotateY: `${pose.spin}deg` },
      ],
    };
  });
  const lid = useAnimatedStyle(() => ({
    borderBottomWidth: interpolate(move.value, [0, 1], [a.lid, b.lid]),
    borderLeftWidth: interpolate(move.value, [0, 1], [a.slantLeft, b.slantLeft]),
    borderRightWidth: interpolate(move.value, [0, 1], [a.slantRight, b.slantRight]),
    borderBottomColor: interpolateColor(move.value, [0, 1], [a.paint.lid, b.paint.lid]),
  }));
  const front = useAnimatedStyle(() => ({
    height: Math.max(
      interpolate(move.value, [0, 1], [floor - a.top - a.lid, floor - b.top - b.lid]) - SEAM,
      0,
    ),
    backgroundColor: interpolateColor(move.value, [0, 1], [a.paint.front, b.paint.front]),
  }));
  const face = useAnimatedStyle(() => {
    const scale = interpolate(move.value, [0, 1], [a.face, b.face]);
    const label = interpolate(move.value, [0, 1], [LABEL_HEIGHT, labelEnd]);
    return {
      // The coin in BadgeReveal takes over from this face at the first frame.
      opacity: isMakingRoom ? 0 : 1,
      // Scaled from its centre, so the shrunken half is given back below.
      transform: [{ translateY: -label - 8 + (FACE_BASE * (1 - scale)) / 2 }, { scale }],
    };
  });
  const label = useAnimatedStyle(() => ({
    opacity: isMakingRoom ? interpolate(move.value, [0, 0.12], [1, 0], 'clamp') : 1,
    transform: [{ translateY: -interpolate(move.value, [0, 1], [LABEL_HEIGHT, labelEnd]) }],
  }));
  const leaving = useAnimatedStyle(() => ({
    opacity: interpolate(move.value, [0, 0.16], [1, 0], 'clamp'),
  }));
  const arriving = useAnimatedStyle(() => ({
    opacity: interpolate(move.value, [0.75, 1], [0, 1], 'clamp'),
  }));
  const second = useAnimatedStyle(() => ({ opacity: move.value }));
  const place = ordinal(standing.rank);

  return (
    <Animated.View
      accessibilityLabel={`${place}. ${displayNameFor(standing)}, ${scoreLabel}`}
      accessible
      style={[styles.column, column]}
      testID={`match-result-block-${standing.userId}`}
    >
      <Animated.View style={[styles.face, face]}>
        <Animated.View style={[styles.feet, thrown]}>
          <GroupFace
            image={standing.image}
            look="lit"
            name={standing.displayName}
            size={FACE_BASE}
            userId={standing.userId}
          />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.label, label]}>
        <View style={isYou ? styles.chip : null}>
          <Text
            maxFontSizeMultiplier={MAX_TEXT_SCALE}
            numberOfLines={1}
            style={[styles.name, isYou ? styles.chipText : null]}
          >
            {displayNameFor(standing)}
          </Text>
        </View>
        <View style={styles.scoreRow}>
          <Animated.Text
            maxFontSizeMultiplier={MAX_TEXT_SCALE}
            numberOfLines={1}
            style={[styles.score, { color: subtextColors[0] }, leaving]}
          >
            {scoreLabel}
          </Animated.Text>
          {gapLabel ? (
            <Animated.Text
              adjustsFontSizeToFit
              maxFontSizeMultiplier={MAX_TEXT_SCALE}
              numberOfLines={1}
              style={[styles.score, { color: subtextColors[1] }, arriving]}
            >
              {gapLabel}
            </Animated.Text>
          ) : null}
        </View>
      </Animated.View>
      <Animated.View style={[styles.lid, lid]} />
      <Animated.View style={[styles.front, front]}>
        <StageFade color={pageColors[0]} width={stageWidth} />
        <Animated.View style={[StyleSheet.absoluteFill, second]}>
          <StageFade color={pageColors[1]} width={stageWidth} />
        </Animated.View>
        <Numeral
          color={a.paint.ink}
          move={move}
          isLeaving
          scale={[a.numeral, b.numeral]}
          text={String(standing.rank)}
        />
        <Numeral color={b.paint.ink} move={move} scale={[a.numeral, b.numeral]} text={place} />
      </Animated.View>
    </Animated.View>
  );
}

/** "2" on the podium becomes "2nd" on your own step; the two swap mid-move. */
function Numeral({
  text,
  color,
  move,
  scale,
  isLeaving = false,
}: {
  text: string;
  color: string;
  move: SharedValue<number>;
  scale: readonly [number, number];
  isLeaving?: boolean;
}) {
  const style = useAnimatedStyle(() => ({
    // One is gone before the other shows, so the digits never double up.
    opacity: isLeaving
      ? interpolate(move.value, [0.28, 0.38], [1, 0], 'clamp')
      : interpolate(move.value, [0.38, 0.48], [0, 1], 'clamp'),
    transform: [{ scale: interpolate(move.value, [0, 1], [scale[0], scale[1]]) }],
  }));

  return (
    <View pointerEvents="none" style={numeralStyles.room}>
      <Animated.View style={[numeralStyles.origin, style]}>
        <Text allowFontScaling={false} style={[numeralStyles.text, { color }]}>
          {text}
        </Text>
      </Animated.View>
    </View>
  );
}

const NUMERAL_ROOM = 260;

const numeralStyles = StyleSheet.create({
  room: {
    position: 'absolute',
    top: 14,
    left: '50%',
    width: NUMERAL_ROOM,
    marginLeft: -NUMERAL_ROOM / 2,
  },
  text: {
    fontFamily: displayFontFamily,
    fontSize: NUMERAL_BASE,
    letterSpacing: -2,
    lineHeight: NUMERAL_BASE + 4,
    textAlign: 'center',
  },
  origin: {
    transformOrigin: 'top',
  },
});

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    column: {
      position: 'absolute',
    },
    face: {
      position: 'absolute',
      top: -FACE_BASE,
      left: '50%',
      width: FACE_BASE,
      height: FACE_BASE,
      marginLeft: -FACE_BASE / 2,
    },
    /** Squashes against the block, not around its middle. */
    feet: {
      transformOrigin: 'bottom',
    },
    label: {
      position: 'absolute',
      top: 0,
      left: '50%',
      width: LABEL_WIDTH,
      marginLeft: -LABEL_WIDTH / 2,
      alignItems: 'center',
    },
    name: {
      color: theme.colors.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
      lineHeight: 26,
      textAlign: 'center',
    },
    chip: {
      paddingHorizontal: 12,
      borderRadius: radii.full,
      backgroundColor: theme.colors.text,
    },
    chipText: {
      color: theme.colors.background,
    },
    scoreRow: {
      alignSelf: 'stretch',
      height: lineHeight.row,
    },
    score: {
      position: 'absolute',
      left: 0,
      right: 0,
      fontSize: fontSize.sm,
      lineHeight: lineHeight.row,
      textAlign: 'center',
    },
    lid: {
      width: '100%',
      height: 0,
      borderLeftColor: 'transparent',
      borderRightColor: 'transparent',
      borderStyle: 'solid',
    },
    front: {
      marginTop: SEAM,
      overflow: 'hidden',
    },
  });
