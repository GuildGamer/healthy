/**
 * Spec for native FrontPlankMeasure (Swift/Kotlin). Live plank scoring runs
 * in the QuickPose module; keep thresholds and branch rules identical.
 *
 * Front-facing plank: shoulders and hips visible, not a stand, body still.
 * A missing landmark map returns null so the hold clock fails closed.
 */
import type { PoseFrame } from './landmarks';
import { frontFloorFraming, frontFloorHipMidpoint } from './front-floor-framing';
import { looksLikeKneelingUpright, looksLikeStandingUp, shoulderMidpoint } from './pushup-form';
import { STANCE_MIN_LANDMARK_SCORE } from './pose-stance';

/** Shoulder/hip jump above this is not a still hold. Below the hold exit. */
export const FRONT_PLANK_STILL_MAX = 0.035;
/** High enough to enter the hold timer (enter is 0.55). */
export const FRONT_PLANK_HOLD_MEASURE = 0.92;
/** Below hold exit so fidgeting pauses the clock. */
export const FRONT_PLANK_MOVING_MEASURE = 0.2;

export type FrontPlankMeasureState = {
  lastShoulderX: number | null;
  lastShoulderY: number | null;
  lastHipX: number | null;
  lastHipY: number | null;
};

export function createFrontPlankMeasure(): FrontPlankMeasureState {
  return {
    lastShoulderX: null,
    lastShoulderY: null,
    lastHipX: null,
    lastHipY: null,
  };
}

export function resetFrontPlankMeasure(state: FrontPlankMeasureState): FrontPlankMeasureState {
  state.lastShoulderX = null;
  state.lastShoulderY = null;
  state.lastHipX = null;
  state.lastHipY = null;
  return state;
}

function midpointShift(
  lastX: number | null,
  lastY: number | null,
  nextX: number,
  nextY: number,
): number | null {
  if (lastX == null || lastY == null) {
    return null;
  }
  return Math.hypot(nextX - lastX, nextY - lastY);
}

/**
 * 0–1 hold measure. Null when the floor joints are missing.
 * Stance is applied by the caller as well; this still returns 0 for a stand.
 */
export function tickFrontPlankMeasure(
  state: FrontPlankMeasureState,
  frame: PoseFrame | null,
): number | null {
  if (frame == null) {
    resetFrontPlankMeasure(state);
    return null;
  }

  const framing = frontFloorFraming(frame);
  const minScore = STANCE_MIN_LANDMARK_SCORE;
  const shoulder = shoulderMidpoint(frame, minScore);
  const hip = frontFloorHipMidpoint(frame, minScore);
  if (!framing.bodyInFrame || shoulder == null || hip == null) {
    resetFrontPlankMeasure(state);
    return framing.tooClose ? 0 : null;
  }

  if (looksLikeStandingUp(frame, minScore) || looksLikeKneelingUpright(frame, minScore)) {
    resetFrontPlankMeasure(state);
    return 0;
  }

  const shoulderShift = midpointShift(
    state.lastShoulderX,
    state.lastShoulderY,
    shoulder.x,
    shoulder.y,
  );
  const hipShift = midpointShift(state.lastHipX, state.lastHipY, hip.x, hip.y);
  state.lastShoulderX = shoulder.x;
  state.lastShoulderY = shoulder.y;
  state.lastHipX = hip.x;
  state.lastHipY = hip.y;

  if (shoulderShift == null || hipShift == null) {
    return FRONT_PLANK_HOLD_MEASURE;
  }

  const still = shoulderShift <= FRONT_PLANK_STILL_MAX && hipShift <= FRONT_PLANK_STILL_MAX;
  return still ? FRONT_PLANK_HOLD_MEASURE : FRONT_PLANK_MOVING_MEASURE;
}
