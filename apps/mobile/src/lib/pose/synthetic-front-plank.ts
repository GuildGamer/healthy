import type { PoseFrame, PosePoint } from './landmarks';

function point(x: number, y: number): PosePoint {
  return { x, y, score: 0.92 };
}

/** Front-facing plank: head toward the camera, hips below the shoulders. */
export function syntheticFrontPlankFrame(timestampMs: number): PoseFrame {
  return {
    timestampMs,
    points: {
      nose: point(0.5, 0.2),
      leftShoulder: point(0.4, 0.3),
      rightShoulder: point(0.6, 0.3),
      leftElbow: point(0.36, 0.34),
      rightElbow: point(0.64, 0.34),
      leftWrist: point(0.34, 0.38),
      rightWrist: point(0.66, 0.38),
      leftHip: point(0.43, 0.52),
      rightHip: point(0.57, 0.52),
      leftKnee: point(0.44, 0.68),
      rightKnee: point(0.56, 0.68),
    },
  };
}

/** Same plank, shifted enough to count as movement rather than a hold. */
export function syntheticFrontPlankMovedFrame(timestampMs: number): PoseFrame {
  const frame = syntheticFrontPlankFrame(timestampMs);
  for (const joint of Object.values(frame.points)) {
    if (joint) {
      joint.y += 0.06;
    }
  }
  return frame;
}
