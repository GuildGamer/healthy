import type { PoseFrame, PosePoint } from './landmarks';

function point(x: number, y: number): PosePoint {
  return { x, y, score: 0.92 };
}

function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

/**
 * Front-facing sit-up. 0 = lying (short torso), 1 = sat up (shoulders rise,
 * torso taller). Ankles may be missing — floor framing does not need them.
 */
export function syntheticFrontSitUpFrame(
  timestampMs: number,
  /** 0 = lying, 1 = sat up */
  depth: number,
): PoseFrame {
  const clamped = Math.min(1, Math.max(0, depth));
  const shoulderY = lerp(0.58, 0.4, clamped);
  const hipY = lerp(0.72, 0.7, clamped);
  const noseY = lerp(0.54, 0.28, clamped);

  return {
    timestampMs,
    points: {
      nose: point(0.5, noseY),
      leftShoulder: point(0.4, shoulderY),
      rightShoulder: point(0.6, shoulderY),
      leftElbow: point(0.35, shoulderY + 0.04),
      rightElbow: point(0.65, shoulderY + 0.04),
      leftWrist: point(0.32, shoulderY + 0.08),
      rightWrist: point(0.68, shoulderY + 0.08),
      leftHip: point(0.42, hipY),
      rightHip: point(0.58, hipY),
      leftKnee: point(0.4, hipY - 0.22),
      rightKnee: point(0.6, hipY - 0.22),
    },
  };
}
