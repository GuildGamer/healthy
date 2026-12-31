import type { MatchBoard } from '@product/client';
import type { BadgePendingEvent } from '@product/contract';
import { duration, popSpring } from '@product/brand';
import { type ReactNode, useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PodiumRays, tonePodium } from '@/components/podium';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import type { GroupTone } from '../group-tone';
import { RESULT_COPY } from '../match-copy';
import { formatBoardScore } from '../match-metric';
import { BadgeReveal } from './BadgeReveal';
import {
  DOCK_BUTTON_SIZE,
  MOVE_CURVE,
  PODIUM_PLACES,
  RESULT_GUTTER,
  SCROLL_MS,
  WINNER_LANDED_MS,
  ZOOM_MS,
} from './constants';
import {
  badgeHeadline,
  neighbourGap,
  placeHeadline,
  podiumHeadline,
  resultEyebrow,
} from './result-lines';
import { finishers } from './result-plan';
import { ResultTitle } from './ResultTitle';
import type { StageColors } from './stage-colors';
import { type StageMetrics, type StagePerson, stageMetrics, stagePeople } from './stage-poses';
import { StageBlock } from './StageBlock';

interface ResultStageProps {
  board: MatchBoard;
  group: GroupTone;
  colors: StageColors;
  /** Which step the stage has moved to. */
  view: 'podium' | 'place' | 'badge';
  badges: readonly BadgePendingEvent[];
  isStill: boolean;
}

/**
 * The podium, then the same blocks seen from where you stand. Nothing is
 * swapped out between the two: your block takes the middle, or fills the page
 * for a badge to land on.
 */
export function ResultStage({ board, group, colors, view, badges, isStill }: ResultStageProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const metrics = stageMetrics(
    { width, height, insetTop: insets.top, insetBottom: insets.bottom },
    DOCK_BUTTON_SIZE,
  );
  const scored = finishers(board.standings);
  const people = stagePeople({
    scored,
    metrics,
    colors,
    podiumColors: tonePodium({
      tone: group.tone,
      fill: group.fill,
      isPale: theme.deckCards.hasToneRail,
    }),
  });
  const you = scored.find((row) => row.isYou);
  const isLower = scored.findIndex((row) => row.isYou) >= PODIUM_PLACES;
  const moveMs = view === 'place' && isLower ? SCROLL_MS : ZOOM_MS;
  const hasMoved = view !== 'podium';
  const move = useMove(hasMoved, moveMs, isStill);
  const isBadge = view === 'badge';
  const podium = podiumHeadline(board);
  const place = isBadge ? badgeHeadline(board, badges) : placeHeadline(board);
  const titleArea = { top: metrics.titleTop };
  const onPage = useAnimatedStyle(() => ({ opacity: move.value }));
  const onPodium = useAnimatedStyle(() => ({ opacity: 1 - move.value }));

  return (
    <View style={styles.stage} testID="match-result-stage">
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.page }, onPage]}
      />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, onPodium]}>
        <PodiumRays centerY={raysCenter(metrics, 400)} gutter={0} />
      </Animated.View>
      {isBadge ? null : (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, onPage]}>
          <PodiumRays centerY={raysCenter(metrics, 358)} color={colors.rays} gutter={0} />
        </Animated.View>
      )}
      {people.map((person) => (
        <StageBlock
          floor={metrics.floor}
          gapLabel={
            you && (person.role === 'ahead' || person.role === 'behind')
              ? neighbourGap(board, you, person.standing)
              : ''
          }
          hasArrived={hasMoved}
          isMakingRoom={isBadge && person.role === 'you'}
          isStill={isStill}
          key={person.standing.userId}
          move={move}
          pageColors={[theme.colors.background, colors.page]}
          // Under a badge the podium stays put; your block grows over it.
          person={isBadge ? { ...person, place: person.podium } : person}
          scoreLabel={
            formatBoardScore(board.scoringMode, board.metric, person.standing.score).value
          }
          stageWidth={width}
          subtextColors={[theme.colors.muted, colors.subtext]}
        />
      ))}
      {isBadge ? (
        <>
          <PageFill
            colors={colors}
            height={height}
            metrics={metrics}
            move={move}
            width={width}
            you={people.find((person) => person.role === 'you' && person.podiumPlace !== null)}
          />
          <Arriving delayMs={isStill ? 0 : ZOOM_MS} isStill={isStill}>
            <PodiumRays
              centerY={metrics.titleTop + 150 * metrics.scaleY}
              color={colors.rays}
              gutter={0}
            />
          </Arriving>
        </>
      ) : null}
      <Animated.View pointerEvents="none" style={[styles.title, titleArea]}>
        <PodiumTitle hasMoved={hasMoved} isStill={isStill}>
          <ResultTitle
            color={theme.colors.text}
            detail={podium.detail}
            detailColor={theme.colors.muted}
            eyebrow={resultEyebrow(board)}
            testID="match-result-headline"
            title={podium.title}
          />
        </PodiumTitle>
      </Animated.View>
      {hasMoved ? (
        <View pointerEvents="none" style={[styles.title, titleArea]}>
          {isBadge ? (
            <BadgeReveal
              delayMs={ZOOM_MS - 180}
              events={badges}
              isStill={isStill}
              scale={Math.min(metrics.scaleX, metrics.scaleY)}
            />
          ) : null}
          <Arriving delayMs={isBadge ? ZOOM_MS + 160 : moveMs - 150} isInline isStill={isStill}>
            <ResultTitle
              color={colors.text}
              detail={place.detail}
              detailColor={colors.subtext}
              eyebrow={
                isBadge
                  ? badges.length > 1
                    ? RESULT_COPY.earnedTwo
                    : RESULT_COPY.earnedOne
                  : undefined
              }
              isEyebrowStrong
              size={isBadge ? 54 : 52}
              testID="match-result-place"
              title={place.title}
            />
          </Arriving>
        </View>
      ) : null}
    </View>
  );
}

function raysCenter(metrics: StageMetrics, design: number): number {
  return metrics.floor - (756 - design) * metrics.scaleY;
}

function useMove(hasMoved: boolean, durationMs: number, isStill: boolean): SharedValue<number> {
  const move = useSharedValue(0);

  useEffect(() => {
    if (!hasMoved) {
      move.value = 0;
      return;
    }

    move.value = isStill
      ? 1
      : withTiming(1, { duration: durationMs, easing: Easing.bezier(...MOVE_CURVE) });
  }, [durationMs, hasMoved, isStill, move]);

  return move;
}

/** Your block, growing until it is the page. */
function PageFill({
  you,
  move,
  colors,
  metrics,
  width,
  height,
}: {
  you: StagePerson | undefined;
  move: SharedValue<number>;
  colors: StageColors;
  metrics: StageMetrics;
  width: number;
  height: number;
}) {
  const from = you
    ? { left: you.podium.x, top: you.podium.top, width: you.podium.width }
    : { left: 0, top: metrics.floor, width };
  const front = you?.podium.paint.front ?? colors.page;
  const style = useAnimatedStyle(() => ({
    left: interpolate(move.value, [0, 1], [from.left, 0]),
    top: interpolate(move.value, [0, 1], [from.top, 0]),
    width: interpolate(move.value, [0, 1], [from.width, width]),
    height: interpolate(move.value, [0, 1], [metrics.floor - from.top, height]),
    backgroundColor: interpolateColor(move.value, [0, 1], [front, colors.page]),
  }));

  return <Animated.View pointerEvents="none" style={[styles.fill, style]} />;
}

/** The podium's own headline: lands with the winner, gone as soon as the stage moves. */
function PodiumTitle({
  children,
  hasMoved,
  isStill,
}: {
  children: ReactNode;
  hasMoved: boolean;
  isStill: boolean;
}) {
  const shown = useSharedValue(isStill ? 1 : 0);

  useEffect(() => {
    if (hasMoved) {
      shown.value = withTiming(0, { duration: isStill ? 0 : duration.bump });
      return;
    }

    shown.value = isStill ? 1 : withDelay(WINNER_LANDED_MS, withSpring(1, popSpring));
  }, [hasMoved, isStill, shown]);

  const style = useAnimatedStyle(() => ({
    opacity: Math.min(shown.value, 1),
    transform: [{ scale: hasMoved ? 1 : 0.8 + 0.2 * shown.value }],
  }));

  return (
    <Animated.View
      accessibilityElementsHidden={hasMoved}
      importantForAccessibility={hasMoved ? 'no-hide-descendants' : 'auto'}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

function Arriving({
  children,
  delayMs,
  isStill,
  isInline = false,
}: {
  children: ReactNode;
  delayMs: number;
  isStill: boolean;
  isInline?: boolean;
}) {
  const shown = useSharedValue(0);

  useEffect(() => {
    // Reduce Motion keeps a short fade, so the change still reads as a change.
    shown.value = isStill
      ? withTiming(1, { duration: duration.nativeFade })
      : withDelay(
          delayMs,
          withTiming(1, { duration: duration.fill, easing: Easing.out(Easing.cubic) }),
        );
  }, [delayMs, isStill, shown]);

  const style = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: isInline && !isStill ? 20 * (1 - shown.value) : 0 }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[isInline ? null : StyleSheet.absoluteFill, style]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
  },
});

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    stage: {
      ...StyleSheet.absoluteFillObject,
      overflow: 'hidden',
      backgroundColor: theme.colors.background,
    },
    title: {
      position: 'absolute',
      left: RESULT_GUTTER,
      right: RESULT_GUTTER,
    },
  });
