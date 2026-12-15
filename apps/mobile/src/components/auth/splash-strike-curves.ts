import {
  SPLASH_BEAT_MS,
  SPLASH_BURST_CROUCH_BEATS,
  SPLASH_BURST_CROUCH_SCALE,
  SPLASH_BURST_GROW_BEATS,
  SPLASH_BURST_SCALE,
  SPLASH_BURST_SNAP_BEATS,
  SPLASH_CROUCH_SCALE,
  SPLASH_IMPACT_SETTLE_BEATS,
  SPLASH_IMPACT_SQUASH_Y,
  SPLASH_IMPACT_STRETCH_X,
  SPLASH_MARK_SCALE,
  SPLASH_STRIKE_BEATS,
  SPLASH_SWEEP,
  SPLASH_WORD_ENTRANCE_BEATS,
  SPLASH_WORD_RISE,
} from './constants/splash-intro';

/** Milliseconds after the native splash hides. */
export interface StrikeTiming {
  slashStart: number;
  impact: number;
  wordStart: number;
  introEnd: number;
}

/** Milliseconds after the burst starts. */
export interface BurstTiming {
  growStart: number;
  done: number;
}

export interface TileScale {
  x: number;
  y: number;
}

export interface WordmarkPose {
  opacity: number;
  offsetY: number;
}

export interface BurstPose {
  scale: number;
  tileOpacity: number;
  markOpacity: number;
  wordOpacity: number;
}

export interface SampledCurve {
  inputRange: number[];
  outputRange: number[];
}

const SAMPLE_STEP_MS = 8;
/** A jump is two samples this close together; never equal, which native interpolation cannot divide by. */
const JUMP_LEAD_MS = 0.01;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const easeOutCubic = (p: number) => 1 - (1 - p) ** 3;
const easeInCubic = (p: number) => p ** 3;
const easeInQuad = (p: number) => p * p;
const easeOutBack = (p: number) => {
  const overshoot = 1.70158;
  return 1 + (overshoot + 1) * (p - 1) ** 3 + overshoot * (p - 1) ** 2;
};

function progress(time: number, start: number, duration: number): number {
  return clamp01((time - start) / duration);
}

export function strikeTiming(beatMs = SPLASH_BEAT_MS): StrikeTiming {
  return {
    slashStart: SPLASH_STRIKE_BEATS.slashStart * beatMs,
    impact: SPLASH_STRIKE_BEATS.impact * beatMs,
    wordStart: SPLASH_STRIKE_BEATS.wordStart * beatMs,
    introEnd: SPLASH_STRIKE_BEATS.introEnd * beatMs,
  };
}

export function burstTiming(beatMs = SPLASH_BEAT_MS): BurstTiming {
  const growStart = SPLASH_BURST_CROUCH_BEATS * beatMs;
  return { growStart, done: growStart + SPLASH_BURST_GROW_BEATS * beatMs };
}

/** 1 at the moment of impact, wobbling down to rest over the settle. */
function impactWobble(time: number, impact: number, beatMs: number): number {
  const settle = SPLASH_IMPACT_SETTLE_BEATS * beatMs;
  if (time < impact || time > impact + settle) {
    return 0;
  }
  const p = (time - impact) / settle;
  return Math.exp(-5 * p) * Math.cos(3 * Math.PI * p);
}

/** Crouches while the bolt winds up, then stretches wide on the hit and wobbles to rest. */
export function strikeScale(time: number, beatMs = SPLASH_BEAT_MS): TileScale {
  const timing = strikeTiming(beatMs);
  if (time < timing.impact) {
    const crouch = easeOutCubic(progress(time, 0, timing.slashStart));
    const scale = mix(1, SPLASH_CROUCH_SCALE, crouch);
    return { x: scale, y: scale };
  }
  const wobble = impactWobble(time, timing.impact, beatMs);
  return { x: 1 + SPLASH_IMPACT_STRETCH_X * wobble, y: 1 - SPLASH_IMPACT_SQUASH_Y * wobble };
}

/** How far the bolt's front has travelled along its heading, in tile points. */
export function sweepFront(time: number, beatMs = SPLASH_BEAT_MS): number {
  const timing = strikeTiming(beatMs);
  const reveal = easeInQuad(progress(time, timing.slashStart, timing.impact - timing.slashStart));
  return SPLASH_MARK_SCALE * (SPLASH_SWEEP.start + SPLASH_SWEEP.length * reveal);
}

/** The wordmark rises into place with a small overshoot. */
export function wordmarkPose(time: number, beatMs = SPLASH_BEAT_MS): WordmarkPose {
  const p = progress(time, strikeTiming(beatMs).wordStart, SPLASH_WORD_ENTRANCE_BEATS * beatMs);
  return { opacity: clamp01(p * 1.6), offsetY: SPLASH_WORD_RISE * (1 - easeOutBack(p)) };
}

/** Crouch back, then the tile grows into a window onto the app underneath. */
export function burstPose(time: number, beatMs = SPLASH_BEAT_MS): BurstPose {
  const timing = burstTiming(beatMs);
  const crouch = easeOutCubic(progress(time, 0, timing.growStart));
  const grow = easeInCubic(progress(time, timing.growStart, timing.done - timing.growStart));
  return {
    scale: mix(1, SPLASH_BURST_CROUCH_SCALE, crouch) * mix(1, SPLASH_BURST_SCALE, grow),
    tileOpacity: 1 - clamp01((grow - 0.3) / 0.7),
    markOpacity: 1 - clamp01(grow / 0.2),
    wordOpacity: 1 - crouch,
  };
}

/** Waits for the intro to land, then for the next half-beat of the strike's grid. */
export function burstDelay(elapsedMs: number, beatMs = SPLASH_BEAT_MS): number {
  const step = SPLASH_BURST_SNAP_BEATS * beatMs;
  const earliest = Math.max(elapsedMs, strikeTiming(beatMs).introEnd);
  return Math.ceil(earliest / step) * step - elapsedMs;
}

/**
 * Samples a curve into a native-driver interpolation. `breaks` are moments
 * the curve jumps, sampled on both sides so the jump stays a single frame.
 */
export function sampleCurve(
  curve: (time: number) => number,
  durationMs: number,
  breaks: readonly number[] = [],
): SampledCurve {
  const samples: [number, number][] = [];
  for (let time = 0; time < durationMs; time += SAMPLE_STEP_MS) {
    if (!breaks.includes(time)) {
      samples.push([time, curve(time)]);
    }
  }
  samples.push([durationMs, curve(durationMs)]);
  breaks.forEach((at) => {
    samples.push([at - JUMP_LEAD_MS, curve(at - JUMP_LEAD_MS)], [at, curve(at)]);
  });
  samples.sort(([timeA], [timeB]) => timeA - timeB);
  return {
    inputRange: samples.map(([time]) => time),
    outputRange: samples.map(([, value]) => value),
  };
}
