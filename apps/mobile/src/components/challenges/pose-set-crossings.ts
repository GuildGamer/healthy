import { POSE_HOLD_FINAL_SECONDS } from './constants/pose-set-feedback';

export type PoseSetMilestoneKind = 'target' | 'beat' | 'best';

export type PoseSetMilestoneThresholds = {
  target: number | null;
  beat: number | null;
  best: number | null;
};

const THRESHOLD_KINDS: readonly PoseSetMilestoneKind[] = ['target', 'beat', 'best'];

/**
 * Returns milestone kinds whose thresholds were newly reached between reps.
 * Target and beat use inclusive crossing; personal best requires strictly beating.
 */
export function poseSetMilestonesCrossed(input: {
  previousCount: number;
  nextCount: number;
  thresholds: PoseSetMilestoneThresholds;
}): PoseSetMilestoneKind[] {
  const { previousCount, nextCount, thresholds } = input;
  if (nextCount <= previousCount) {
    return [];
  }

  const crossed: PoseSetMilestoneKind[] = [];

  for (const kind of THRESHOLD_KINDS) {
    const threshold = thresholds[kind];
    if (threshold == null || threshold <= 0) {
      continue;
    }

    if (kind === 'best') {
      if (previousCount <= threshold && nextCount > threshold) {
        crossed.push(kind);
      }
      continue;
    }

    if (previousCount < threshold && nextCount >= threshold) {
      crossed.push(kind);
    }
  }

  return crossed;
}

/**
 * Which whole second in the hold countdown should play a tick sound, if any.
 * Announces each second once while remaining time is in the final window.
 */
export function holdCountdownSecond(input: {
  elapsedSeconds: number;
  targetSeconds: number;
  lastAnnouncedSecond: number | null;
}): number | null {
  const { elapsedSeconds, targetSeconds, lastAnnouncedSecond } = input;
  if (targetSeconds <= 0) {
    return null;
  }

  const remaining = targetSeconds - elapsedSeconds;
  if (remaining < 1 || remaining > POSE_HOLD_FINAL_SECONDS) {
    return null;
  }

  const second = Math.ceil(remaining);
  if (second === lastAnnouncedSecond) {
    return null;
  }

  return second;
}