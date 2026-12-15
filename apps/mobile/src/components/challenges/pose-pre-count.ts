import { playSound } from '@/lib/sound';
import {
  POSE_PRE_COUNT_GO_MS,
  POSE_PRE_COUNT_SECONDS,
  POSE_PRE_COUNT_TICK_MS,
} from './constants/pose-set-feedback';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export type PosePreCountHandle = {
  promise: Promise<boolean>;
  cancel: () => void;
};

/**
 * Manual camera starts: 3-2-1 then Go, with count cues. Resolves false when
 * cancelled (user leaves mid-sequence).
 */
export function runPosePreCount(onDigit: (seconds: number) => void): PosePreCountHandle {
  let cancelled = false;

  const promise = (async () => {
    for (const seconds of POSE_PRE_COUNT_SECONDS) {
      if (cancelled) {
        return false;
      }

      onDigit(seconds);
      void playSound('count');
      await delay(POSE_PRE_COUNT_TICK_MS);
    }

    if (cancelled) {
      return false;
    }

    void playSound('go');
    await delay(POSE_PRE_COUNT_GO_MS);
    return !cancelled;
  })();

  return {
    promise,
    cancel: () => {
      cancelled = true;
    },
  };
}