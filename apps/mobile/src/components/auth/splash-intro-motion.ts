import { Animated, Easing } from 'react-native';
import { SPLASH_EXIT_FADE_MS, SPLASH_MARK_SCALE, SPLASH_SWEEP } from './constants/splash-intro';
import {
  burstDelay,
  burstPose,
  burstTiming,
  sampleCurve,
  strikeScale,
  strikeTiming,
  sweepFront,
  wordmarkPose,
} from './splash-strike-curves';

type SplashPhase = 'held' | 'striking' | 'resting' | 'exiting';

type AnimatedNumber =
  | Animated.AnimatedInterpolation<number>
  | Animated.AnimatedMultiplication<number>
  | Animated.AnimatedAddition<number>;

/** One side of the bolt's front: where its clip edge is, and the offset that holds the drawing still. */
export interface SweepEdge {
  edge: AnimatedNumber;
  counterEdge: AnimatedNumber;
}

/** Everything the splash draws, derived from two native-driven clocks. */
export interface SplashPose {
  tileScaleX: AnimatedNumber;
  tileScaleY: AnimatedNumber;
  tileOpacity: AnimatedNumber;
  markOpacity: AnimatedNumber;
  /** The finished mark shows behind the bolt's front, the whole b ahead of it. */
  sweepBehind: SweepEdge;
  sweepAhead: SweepEdge;
  wordOpacity: AnimatedNumber;
  wordOffsetY: AnimatedNumber;
}

export interface SplashIntroCues {
  /** The bolt lands. */
  onStrike: () => void;
  /** The tile bursts open onto the app. */
  onBurst: () => void;
}

export interface SplashIntroMotion {
  introClock: Animated.Value;
  exitClock: Animated.Value;
  layerOpacity: Animated.Value;
  pose: SplashPose;
  /** Does nothing once the intro has started or the exit has begun. */
  startIntro: (isReduceMotionEnabled: boolean) => void;
  /** Bursts on the strike's grid once the intro has landed; with Reduce Motion, fades. */
  exit: (onExited: () => void) => void;
  stop: () => void;
}

const STRIKE = strikeTiming();
const BURST = burstTiming();
const SWEEP_SEAM_PT = SPLASH_MARK_SCALE * SPLASH_SWEEP.seam;

function follow(
  clock: Animated.Value,
  curve: (time: number) => number,
  durationMs: number,
  breaks: readonly number[] = [],
): Animated.AnimatedInterpolation<number> {
  return clock.interpolate({ ...sampleCurve(curve, durationMs, breaks), extrapolate: 'clamp' });
}

function sweepEdge(edge: AnimatedNumber): SweepEdge {
  return { edge, counterEdge: Animated.multiply(edge, -1) };
}

function createPose(introClock: Animated.Value, exitClock: Animated.Value): SplashPose {
  const impactJump = [STRIKE.impact];
  const followIntro = (curve: (time: number) => number, breaks: readonly number[] = []) =>
    follow(introClock, curve, STRIKE.introEnd, breaks);
  const followBurst = (curve: (time: number) => number) => follow(exitClock, curve, BURST.done);
  const burstScale = followBurst((time) => burstPose(time).scale);
  const front = followIntro(sweepFront);

  return {
    tileScaleX: Animated.multiply(followIntro((time) => strikeScale(time).x, impactJump), burstScale),
    tileScaleY: Animated.multiply(followIntro((time) => strikeScale(time).y, impactJump), burstScale),
    tileOpacity: followBurst((time) => burstPose(time).tileOpacity),
    markOpacity: followBurst((time) => burstPose(time).markOpacity),
    sweepBehind: sweepEdge(front),
    sweepAhead: sweepEdge(Animated.add(front, -SWEEP_SEAM_PT)),
    wordOpacity: Animated.multiply(
      followIntro((time) => wordmarkPose(time).opacity),
      followBurst((time) => burstPose(time).wordOpacity),
    ),
    wordOffsetY: followIntro((time) => wordmarkPose(time).offsetY),
  };
}

function runClock(clock: Animated.Value, durationMs: number, delayMs = 0) {
  return Animated.timing(clock, {
    toValue: durationMs,
    duration: durationMs,
    delay: delayMs,
    easing: Easing.linear,
    useNativeDriver: true,
  });
}

/**
 * The splash timeline, outside React so it survives re-renders: a whole b
 * takes the bolt on the half-beat, the wordmark lands on the beat, and once
 * launch is ready the tile crouches and bursts open onto the app. The burst
 * waits for the strike to land but never for anything else.
 */
export function createSplashIntroMotion(cues: SplashIntroCues): SplashIntroMotion {
  const introClock = new Animated.Value(0);
  const exitClock = new Animated.Value(0);
  const layerOpacity = new Animated.Value(1);
  const pose = createPose(introClock, exitClock);
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const running = new Set<Animated.CompositeAnimation>();
  let phase: SplashPhase = 'held';
  let startedAt = 0;
  let isReduced = false;

  function cueAt(delayMs: number, cue: () => void) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      cue();
    }, delayMs);
    timers.add(timer);
  }

  function run(animation: Animated.CompositeAnimation, onFinished?: () => void) {
    running.add(animation);
    animation.start(({ finished }) => {
      running.delete(animation);
      if (finished) {
        onFinished?.();
      }
    });
  }

  function startIntro(isReduceMotionEnabled: boolean) {
    if (phase !== 'held') {
      return;
    }

    startedAt = Date.now();
    isReduced = isReduceMotionEnabled;
    if (isReduceMotionEnabled) {
      introClock.setValue(STRIKE.introEnd);
      phase = 'resting';
      return;
    }

    phase = 'striking';
    cueAt(STRIKE.impact, cues.onStrike);
    run(runClock(introClock, STRIKE.introEnd), () => {
      if (phase === 'striking') {
        phase = 'resting';
      }
    });
  }

  function fadeOut(onExited: () => void) {
    run(
      Animated.timing(layerOpacity, {
        toValue: 0,
        duration: SPLASH_EXIT_FADE_MS,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      onExited,
    );
  }

  function burst(onExited: () => void) {
    const delay = burstDelay(Date.now() - startedAt);
    cueAt(delay + BURST.growStart, cues.onBurst);
    run(runClock(exitClock, BURST.done, delay), onExited);
  }

  function exit(onExited: () => void) {
    if (phase === 'exiting') {
      return;
    }

    const hasStruck = phase !== 'held';
    phase = 'exiting';
    if (isReduced || !hasStruck) {
      fadeOut(onExited);
      return;
    }
    burst(onExited);
  }

  function stop() {
    timers.forEach(clearTimeout);
    timers.clear();
    running.forEach((animation) => animation.stop());
  }

  return { introClock, exitClock, layerOpacity, pose, startIntro, exit, stop };
}
