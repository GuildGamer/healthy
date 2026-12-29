import { useEffect, useState } from 'react';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import type { AthletePalette, AthleteRenderer } from './athlete-renderer';
import { STILL_MOTION_SECONDS } from './choreography';
import { createAthleteTimeline } from './timeline';
import { useIsAppActive } from './use-is-app-active';

/** After a stall or a spell in the background he carries on from where he was, not from where he would be. */
const LONGEST_STEP_MS = 100;
/** Drawing waits for the last frame, and longer than this means the phone is not keeping up. */
const SLOW_DRAW_MS = 8;

function createStage() {
  return { timeline: createAthleteTimeline(), playedMs: 0 };
}

interface AthleteLoopOptions {
  renderer: AthleteRenderer | null;
  palette: AthletePalette;
  isPresent: boolean;
}

/** Draws him every frame while there is something to see, and not at all otherwise. */
export function useAthleteLoop({ renderer, palette, isPresent }: AthleteLoopOptions): void {
  const isReduceMotionEnabled = useReduceMotion();
  const isAppActive = useIsAppActive();
  const [stage] = useState(createStage);

  useEffect(() => {
    if (!renderer || !isAppActive) {
      return;
    }
    if (isReduceMotionEnabled) {
      renderer.drawStill(STILL_MOTION_SECONDS, palette);
      return;
    }

    let previousMs: number | null = null;
    let restUntilMs = 0;
    let request = requestAnimationFrame(function step(nowMs) {
      const startedMs = performance.now();
      if (startedMs < restUntilMs) {
        request = requestAnimationFrame(step);
        return;
      }
      stage.playedMs += Math.min(nowMs - (previousMs ?? nowMs), LONGEST_STEP_MS);
      previousMs = nowMs;
      const moment = stage.timeline.momentAt(stage.playedMs, isPresent);
      if (!moment) {
        renderer.clear();
        return;
      }
      renderer.draw(moment, palette);
      // A slow phone gets as long again to answer taps before the next frame.
      const finishedMs = performance.now();
      const tookMs = finishedMs - startedMs;
      restUntilMs = tookMs > SLOW_DRAW_MS ? finishedMs + tookMs : 0;
      request = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(request);
  }, [renderer, palette, isPresent, isReduceMotionEnabled, isAppActive, stage]);
}
