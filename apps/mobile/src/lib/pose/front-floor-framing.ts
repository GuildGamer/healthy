/**
 * Spec for native FrontFloorFraming (Swift/Kotlin). Plank and sit-ups score
 * from these joints; live counting runs in the QuickPose module.
 *
 * Floor work facing the phone is foreshortened. Face, shoulders, and hips
 * are enough — ankles often sit at the edge of a small room.
 */
import { averagePoint, type PoseFrame, type PosePoint } from './landmarks';
import { MAX_SHOULDER_WIDTH, shoulderMidpoint } from './pushup-form';

export const FRONT_FLOOR_MIN_LANDMARK_SCORE = 0.2;

export type FrontFloorFraming = {
  bodyInFrame: boolean;
  tooClose: boolean;
};

function pointUsable(point: PosePoint | undefined, minScore: number): point is PosePoint {
  return point != null && point.score >= minScore;
}

export function frontFloorHipMidpoint(
  frame: PoseFrame,
  minScore = FRONT_FLOOR_MIN_LANDMARK_SCORE,
): PosePoint | null {
  return averagePoint(
    pointUsable(frame.points.leftHip, minScore) ? frame.points.leftHip : undefined,
    pointUsable(frame.points.rightHip, minScore) ? frame.points.rightHip : undefined,
  );
}

export function frontFloorShoulderWidth(
  frame: PoseFrame,
  minScore = FRONT_FLOOR_MIN_LANDMARK_SCORE,
): number | null {
  const left = frame.points.leftShoulder;
  const right = frame.points.rightShoulder;
  if (!pointUsable(left, minScore) || !pointUsable(right, minScore)) {
    return null;
  }
  return Math.hypot(right.x - left.x, right.y - left.y);
}

export function frontFloorFaceVisible(
  frame: PoseFrame,
  minScore = FRONT_FLOOR_MIN_LANDMARK_SCORE,
): boolean {
  return pointUsable(frame.points.nose, minScore);
}

/**
 * Floor framing for a front-facing plank or sit-up.
 * Needs a face (or both shoulders) plus hips. Wide shoulders mean too close.
 */
export function frontFloorFraming(frame: PoseFrame | null): FrontFloorFraming {
  if (frame == null) {
    return { bodyInFrame: false, tooClose: false };
  }

  const minScore = FRONT_FLOOR_MIN_LANDMARK_SCORE;
  const shoulders = shoulderMidpoint(frame, minScore);
  const hips = frontFloorHipMidpoint(frame, minScore);
  const faceOrShoulders = frontFloorFaceVisible(frame, minScore) || shoulders != null;
  const width = frontFloorShoulderWidth(frame, minScore);
  const tooClose = width != null && width > MAX_SHOULDER_WIDTH;

  return {
    tooClose,
    bodyInFrame: faceOrShoulders && hips != null && shoulders != null && !tooClose,
  };
}
