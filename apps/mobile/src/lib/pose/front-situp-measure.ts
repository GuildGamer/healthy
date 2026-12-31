/**
 * Spec for native FrontSitUpMeasure (Swift/Kotlin). Live sit-up scoring runs
 * in the QuickPose module; keep thresholds and branch rules identical.
 *
 * Front-facing sit-up, phone facing the person:
 * lying — short torso, shoulders low in the frame;
 * sitting up — shoulders rise and the torso gets taller.
 */
import type { PoseFrame } from './landmarks';
import { frontFloorFraming, frontFloorHipMidpoint } from './front-floor-framing';
import { looksLikeStandingUp, shoulderMidpoint } from './pushup-form';
import { STANCE_MIN_LANDMARK_SCORE } from './pose-stance';

/** Shoulder rise, in normalized y, treated as a full sit-up. */
export const FRONT_SITUP_RISE_SPAN = 0.12;
/** Torso-span gain treated as a full sit-up. */
export const FRONT_SITUP_SPAN_GAIN = 0.12;
/** Lying calibration: keep the lowest shoulders / shortest torso. */
export const FRONT_SITUP_LYING_SPAN_MAX = 0.34;

export type FrontSitUpMeasureState = {
  lyingShoulderY: number | null;
  lyingTorsoSpan: number | null;
};

export function createFrontSitUpMeasure(): FrontSitUpMeasureState {
  return { lyingShoulderY: null, lyingTorsoSpan: null };
}

export function resetFrontSitUpMeasure(state: FrontSitUpMeasureState): FrontSitUpMeasureState {
  state.lyingShoulderY = null;
  state.lyingTorsoSpan = null;
  return state;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function rememberLying(
  state: FrontSitUpMeasureState,
  shoulderY: number,
  torsoSpan: number,
): void {
  if (state.lyingShoulderY == null || shoulderY > state.lyingShoulderY) {
    state.lyingShoulderY = shoulderY;
  }
  if (state.lyingTorsoSpan == null || torsoSpan < state.lyingTorsoSpan) {
    state.lyingTorsoSpan = torsoSpan;
  }
}

/**
 * 0 = lying, 1 = sat up. Null when floor joints are missing.
 */
export function tickFrontSitUpMeasure(
  state: FrontSitUpMeasureState,
  frame: PoseFrame | null,
): number | null {
  if (frame == null) {
    return null;
  }

  const framing = frontFloorFraming(frame);
  const minScore = STANCE_MIN_LANDMARK_SCORE;
  const shoulder = shoulderMidpoint(frame, minScore);
  const hip = frontFloorHipMidpoint(frame, minScore);
  if (!framing.bodyInFrame || shoulder == null || hip == null) {
    return framing.tooClose ? 0 : null;
  }

  if (looksLikeStandingUp(frame, minScore)) {
    return 0;
  }

  const torsoSpan = hip.y - shoulder.y;
  if (torsoSpan <= FRONT_SITUP_LYING_SPAN_MAX) {
    rememberLying(state, shoulder.y, torsoSpan);
  }

  if (state.lyingShoulderY == null || state.lyingTorsoSpan == null) {
    rememberLying(state, shoulder.y, torsoSpan);
    return 0;
  }

  const rise = (state.lyingShoulderY - shoulder.y) / FRONT_SITUP_RISE_SPAN;
  const spanGain = (torsoSpan - state.lyingTorsoSpan) / FRONT_SITUP_SPAN_GAIN;
  return clamp01(Math.max(rise, spanGain));
}
