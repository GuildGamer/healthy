import type { MatchBoard } from '@product/client';
import type { BadgePendingEvent } from '@product/contract';
import { duration } from '@product/brand';
import { type ReactNode, useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { buildWinBurst, WIN_BURST_MS, WinBurst } from '@/components/celebration';
import { tonePodium } from '@/components/podium';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { topAccoladeByUser } from '../accolades';
import type { GroupTone } from '../group-tone';
import { RESULT_COPY } from '../match-copy';
import { BADGE_ROOM, badgeRest, BadgeReveal, type FlipFrom } from './BadgeReveal';
import { DOCK_BUTTON_SIZE, MOVE_CURVE, PODIUM_PLACES, RESULT_GUTTER } from './constants';
import { BADGE_LANDS_MS, podiumTimes, shakeOffset, SLAM_CONTACT_MS, track } from './landing-motion';
import {
  badgeHeadline,
  neighbourGap,
  placeHeadline,
  podiumHeadline,
  podiumScore,
  resultEyebrow,
} from './result-lines';
import { finishers } from './result-plan';
import { ResultTitle } from './ResultTitle';
import type { StageColors } from './stage-colors';
import {
  FACE_BASE,
  LABEL_HEIGHT,
  type StageMetrics,
  type StagePerson,
  stageMetrics,
  stagePeople,
} from './stage-poses';
import { badgeShots, winShots } from './stage-shots';
import { StageBlock } from './StageBlock';
import { type RaysPose, ShockRing, StageRays, useStageClock } from './StageCues';
import { type StageView, useStageView } from './useStageView';

const RAYS_RADIUS = 330;
/** A phone this tall gets the burst at full power. */
const DESIGN_HEIGHT = 844;
const RAYS_SETTLE_MS = 6000;

interface ResultStageProps {
  board: MatchBoard;
  group: GroupTone;
  colors: StageColors;
  /** Which step the stage has moved to. */
  view: StageView;
  badges: readonly BadgePendingEvent[];
  isStill: boolean;
  /** Confetti belongs to the end of a contest; a week keeps the rest of it. */
  hasConfetti?: boolean;
}

/**
 * The podium, then the same blocks seen from where you stand. Nothing is
 * swapped out between the two: your block takes the middle, or fills the page
 * while your face comes round as the badge. Going back runs the same move the
 * other way.
 */
export function ResultStage({
  board,
  group,
  colors,
  view,
  badges,
  isStill,
  hasConfetti = true,
}: ResultStageProps) {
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
  const youWon = scored[0]?.isYou ?? false;
  const isLower = scored.findIndex((row) => row.isYou) >= PODIUM_PLACES;
  const { drawnView, moveMs, hasLeftPodium, isSettled } = useStageView({ view, isLower, isStill });
  const hasMoved = view !== 'podium';
  const isBadge = drawnView === 'badge';
  const times = podiumTimes(scored.length);
  const move = useMove(hasMoved, moveMs, isStill);
  const entrance = useStageClock({
    isRunning: true,
    lengthMs: times.hit + WIN_BURST_MS,
    isStill,
    isHurried: hasLeftPodium,
    isSettled,
  });
  const sinceTap = useStageClock({
    isRunning: hasMoved,
    lengthMs: BADGE_LANDS_MS + WIN_BURST_MS,
    isStill,
    isSettled,
    rewindMs: moveMs,
  });

  const podium = podiumHeadline(board);
  const place = isBadge ? badgeHeadline(board, badges) : placeHeadline(board);
  const accolade = you && !isBadge ? topAccoladeByUser(board).get(you.userId) : null;
  const titleArea = { top: metrics.titleTop };
  const scale = Math.min(metrics.scaleX, metrics.scaleY);
  const badgeAt = { x: width / 2, y: metrics.titleTop + (BADGE_ROOM / 2) * scale };
  const badgeLandsAt = badgeRest(badges, badgeAt, scale);
  const winner = people.find((person) => person.podiumPlace === 1)?.podium;
  const winnerAt = winner
    ? { x: winner.x + winner.width / 2, y: winner.top }
    : { x: width / 2, y: metrics.floor };
  const { hit, land } = times;

  const onPage = useAnimatedStyle(() => ({ opacity: move.value }));
  const onPodium = useAnimatedStyle(() => ({ opacity: 1 - move.value }));
  const shaken = useAnimatedStyle(() => ({
    transform: [{ translateY: isStill ? 0 : shakeOffset(entrance.value - hit) }],
  }));

  return (
    <View style={styles.stage} testID="match-result-stage">
      <Animated.View style={[StyleSheet.absoluteFill, shaken]}>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.page }, onPage]}
        />
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, onPodium]}>
          <StageRays
            centerX={width / 2}
            centerY={raysCenter(metrics, 400)}
            clock={entrance}
            color={theme.colors.border}
            opacity={0.6}
            pose={(ms) => {
              'worklet';
              return podiumRays(ms, hit);
            }}
            radius={RAYS_RADIUS}
          />
          {isStill ? null : (
            <>
              <StageRays
                centerX={width / 2}
                centerY={raysCenter(metrics, 400)}
                clock={entrance}
                color={group.tone}
                pose={(ms) => {
                  'worklet';
                  return flareRays(ms - hit, youWon ? 0.5 : 0.28);
                }}
                radius={RAYS_RADIUS}
              />
              <ShockRing
                centerX={winnerAt.x}
                centerY={winnerAt.y - 60 * scale}
                color={group.tone}
                cue={{ clock: entrance, at: hit }}
              />
            </>
          )}
        </Animated.View>
        {isBadge ? null : (
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, onPage]}>
            <StageRays
              centerX={width / 2}
              centerY={raysCenter(metrics, 358)}
              clock={sinceTap}
              color={colors.rays}
              pose={(ms) => {
                'worklet';
                return openingRays(ms, moveMs * 1.6, 0.6, 1);
              }}
              radius={RAYS_RADIUS}
            />
          </Animated.View>
        )}
        <Celebration
          clock={entrance}
          height={height}
          isOn={hasConfetti && youWon && !hasLeftPodium && !isStill}
          shots={() =>
            winShots({
              winner: winnerAt,
              width,
              sideY: metrics.floor - 156 * metrics.scaleY,
            })
          }
          startMs={hit}
          testID="match-result-confetti"
        >
          {people.map((person) => (
            <StageBlock
              entrance={entrance}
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
              moveMs={moveMs}
              pageColors={[theme.colors.background, colors.page]}
              // Under a badge the podium stays put; your block grows over it.
              person={isBadge ? { ...person, place: person.podium } : person}
              scoreLabel={podiumScore(board, person.standing.score)}
              sinceTap={sinceTap}
              stageHeight={height}
              stageWidth={width}
              subtextColors={[theme.colors.muted, colors.subtext]}
              times={times}
            />
          ))}
        </Celebration>
        {isBadge && you ? (
          <>
            <PageFill
              colors={colors}
              height={height}
              metrics={metrics}
              move={move}
              width={width}
              you={people.find((person) => person.role === 'you' && person.podiumPlace !== null)}
            />
            <StageRays
              centerX={badgeAt.x}
              centerY={badgeAt.y}
              clock={sinceTap}
              color={colors.rays}
              pose={(ms) => {
                'worklet';
                return openingRays(ms - BADGE_LANDS_MS + 60, 1500, 0.35, 0);
              }}
              radius={RAYS_RADIUS}
            />
            {isStill || !hasMoved ? null : (
              <ShockRing
                centerX={badgeLandsAt.x}
                centerY={badgeLandsAt.y}
                color={group.tone}
                cue={{ clock: sinceTap, at: BADGE_LANDS_MS }}
              />
            )}
            <Celebration
              clock={sinceTap}
              height={height}
              isOn={!isStill && hasMoved && !isSettled}
              shots={() => badgeShots(badgeLandsAt)}
              startMs={BADGE_LANDS_MS}
            >
              <BadgeReveal
                centerX={badgeAt.x}
                centerY={badgeAt.y}
                events={badges}
                from={flipFrom(people, metrics, { ...badgeAt, standing: you })}
                isLeaving={!hasMoved}
                isSettled={isSettled}
                isStill={isStill}
                scale={scale}
                sinceTap={sinceTap}
              />
            </Celebration>
          </>
        ) : null}
        <View pointerEvents="none" style={[styles.title, titleArea]}>
          <Leaving hasLeft={hasMoved} isStill={isStill}>
            <ResultTitle
              color={theme.colors.text}
              detail={podium.detail}
              detailColor={theme.colors.muted}
              entrance={
                isStill ? null : { clock: entrance, titleAt: hit - SLAM_CONTACT_MS, detailAt: land }
              }
              eyebrow={resultEyebrow(board)}
              testID="match-result-headline"
              title={podium.title}
            />
          </Leaving>
        </View>
        {hasMoved ? (
          <View pointerEvents="none" style={[styles.title, titleArea]}>
            {isBadge ? <View style={{ height: BADGE_ROOM * scale }} /> : null}
            <FadeWhenStill isStill={isStill}>
              <ResultTitle
                accolade={accolade}
                color={colors.text}
                detail={place.detail}
                detailColor={colors.subtext}
                entrance={
                  isStill
                    ? null
                    : isBadge
                      ? {
                          clock: sinceTap,
                          titleAt: BADGE_LANDS_MS - 100,
                          eyebrowAt: BADGE_LANDS_MS + 234,
                          detailAt: BADGE_LANDS_MS + 234,
                        }
                      : { clock: sinceTap, titleAt: moveMs - 190, detailAt: moveMs + 117 }
                }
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
            </FadeWhenStill>
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

/** Turning slowly while the podium fills, then opening up as the winner lands. */
function podiumRays(ms: number, hit: number): RaysPose {
  'worklet';
  return {
    opacity: track(ms, [
      [0, 0],
      [hit * 0.6, 0.75],
      [hit, 0.75],
      [hit + 300, 1],
    ]),
    scale: track(ms, [
      [hit, 0.86, 'slowing'],
      [hit + 900, 1],
    ]),
    turn: track(ms, [
      [0, -26],
      [hit, -14, 'slowing'],
      [RAYS_SETTLE_MS, 0],
    ]),
  };
}

/** One flash of the activity's colour on the hit. */
function flareRays(sinceHit: number, peak: number): RaysPose {
  'worklet';
  return {
    opacity: track(sinceHit, [
      [0, 0],
      [110, peak],
      [1150, 0],
    ]),
    scale: track(sinceHit, [
      [0, 0.5, 'slowing'],
      [1150, 1.15],
    ]),
    turn: track(sinceHit, [
      [0, -14, 'slowing'],
      [1150, 10],
    ]),
  };
}

function openingRays(ms: number, length: number, from: number, fromOpacity: number): RaysPose {
  'worklet';
  return {
    opacity: track(ms, [
      [0, fromOpacity],
      [length * 0.4, 1],
    ]),
    scale: track(ms, [
      [0, from, 'slowing'],
      [length, 1],
    ]),
    turn: track(ms, [
      [0, -22, 'slowing'],
      [length, 0],
    ]),
  };
}

function raysCenter(metrics: StageMetrics, design: number): number {
  return metrics.floor - (756 - design) * metrics.scaleY;
}

/** Where your face is as you leave: on your block, or below the page when you were not up there. */
function flipFrom(
  people: readonly StagePerson[],
  metrics: StageMetrics,
  fallback: { x: number; standing: StagePerson['standing'] },
): FlipFrom {
  const you = people.find((person) => person.role === 'you' && person.podiumPlace !== null);
  if (!you) {
    return { standing: fallback.standing, x: fallback.x, y: metrics.floor + 120, size: 88 };
  }

  const size = you.podium.face * FACE_BASE;
  return {
    standing: you.standing,
    x: you.podium.x + you.podium.width / 2,
    y: you.podium.top - LABEL_HEIGHT - 8 - size / 2,
    size,
  };
}

function useMove(hasMoved: boolean, durationMs: number, isStill: boolean): SharedValue<number> {
  const target = hasMoved ? 1 : 0;
  const move = useSharedValue(target);

  useEffect(() => {
    move.value = isStill
      ? target
      : withTiming(target, { duration: durationMs, easing: Easing.bezier(...MOVE_CURVE) });
  }, [durationMs, isStill, move, target]);

  return move;
}

/** Confetti around whoever it is for: most of it falls behind them, some in front. */
function Celebration({
  isOn,
  shots,
  clock,
  startMs,
  height,
  testID,
  children,
}: {
  isOn: boolean;
  shots: () => Parameters<typeof buildWinBurst>[0]['shots'];
  clock: SharedValue<number>;
  startMs: number;
  height: number;
  testID?: string;
  children: ReactNode;
}) {
  // Thrown once: the pieces must not be dealt again because the page drew again.
  const pieces = useMemo(
    () => (isOn ? buildWinBurst({ shots: shots(), seed: 11, power: height / DESIGN_HEIGHT }) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isOn, height],
  );
  const floor = height + 30;

  return (
    <>
      {isOn ? (
        <WinBurst
          clock={clock}
          floor={floor}
          pieces={pieces.filter((piece) => !piece.isFront)}
          startMs={startMs}
          testID={testID}
        />
      ) : null}
      {children}
      {isOn ? (
        <WinBurst
          clock={clock}
          floor={floor}
          pieces={pieces.filter((piece) => piece.isFront)}
          startMs={startMs}
        />
      ) : null}
    </>
  );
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
  const start = you?.podium;
  const from = start
    ? { left: start.x, top: start.top, width: start.width, lid: start.lid, slant: start.slantLeft }
    : { left: 0, top: metrics.floor, width, lid: 0, slant: 0 };
  // It grows past every edge, so the lid leaves over the top and no side ever shows.
  const to = { left: -width / 3, top: -height / 6, width: (width * 5) / 3 };
  const paint = start?.paint ?? { front: colors.page, lid: colors.page };

  const block = useAnimatedStyle(() => ({
    left: interpolate(move.value, [0, 1], [from.left, to.left]),
    top: interpolate(move.value, [0, 1], [from.top, to.top]),
    width: interpolate(move.value, [0, 1], [from.width, to.width]),
  }));
  const lid = useAnimatedStyle(() => ({
    borderBottomColor: interpolateColor(move.value, [0, 1], [paint.lid, colors.page]),
  }));
  const front = useAnimatedStyle(() => ({
    height: interpolate(
      move.value,
      [0, 0.3, 1],
      [metrics.floor - from.top - from.lid - 2, height, height * 1.2],
    ),
    backgroundColor: interpolateColor(move.value, [0, 1], [paint.front, colors.page]),
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.fill, block]}>
      <Animated.View
        style={[
          styles.fillLid,
          {
            borderBottomWidth: from.lid,
            borderLeftWidth: from.slant,
            borderRightWidth: from.slant,
          },
          lid,
        ]}
      />
      <Animated.View style={[styles.fillFront, front]} />
    </Animated.View>
  );
}

/** The podium's own headline goes as soon as the stage moves, and is back as soon as it returns. */
function Leaving({
  children,
  hasLeft,
  isStill,
}: {
  children: ReactNode;
  hasLeft: boolean;
  isStill: boolean;
}) {
  const target = hasLeft ? 0 : 1;
  const shown = useSharedValue(target);

  useEffect(() => {
    shown.value = withTiming(target, { duration: isStill ? 0 : duration.bump });
  }, [isStill, shown, target]);

  const style = useAnimatedStyle(() => ({ opacity: shown.value }));

  return (
    <Animated.View
      accessibilityElementsHidden={hasLeft}
      importantForAccessibility={hasLeft ? 'no-hide-descendants' : 'auto'}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

/** Reduce Motion keeps a short fade, so the change still reads as a change. */
function FadeWhenStill({ children, isStill }: { children: ReactNode; isStill: boolean }) {
  const shown = useSharedValue(isStill ? 0 : 1);

  useEffect(() => {
    if (isStill) {
      shown.value = withTiming(1, { duration: duration.nativeFade });
    }
  }, [isStill, shown]);

  const style = useAnimatedStyle(() => ({ opacity: shown.value }));

  return <Animated.View style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
  },
  fillLid: {
    height: 0,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderStyle: 'solid',
  },
  fillFront: {
    marginTop: 2,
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
