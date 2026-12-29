import { useEffect, useState } from 'react';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import type { AthletePalette, AthleteRenderer } from './athlete-renderer';
import { STILL_MOTION_SECONDS } from './choreography';
import { createFramePace } from './frame-pace';
import { createAthleteTimeline } from './timeline';
import { useIsAppActive } from './use-is-app-active';

/** After a stall or a spell in the background he carries on from where he was, not from where he would be. */
const LONGEST_STEP_MS = 100;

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
  const [isPhoneTooSlow, setIsPhoneTooSlow] = useState(false);
  const isStill = isReduceMotionEnabled || isPhoneTooSlow;

  useEffect(() => {
    if (!renderer || !isAppActive) {
      return;
    }
    if (isStill) {
      renderer.drawStill(STILL_MOTION_SECONDS, palette);
      return;
    }

    const pace = createFramePace();
    let previousMs: number | null = null;
    let request = requestAnimationFrame(function step(nowMs) {
      stage.playedMs += Math.min(nowMs - (previousMs ?? nowMs), LONGEST_STEP_MS);
      previousMs = nowMs;
      const moment = stage.timeline.momentAt(stage.playedMs, isPresent);
      if (!moment) {
        renderer.clear();
        return;
      }
      const startedMs = performance.now();
      if (pace.isReadyAt(startedMs)) {
        // Sending a frame does not wait for it to be drawn, so without this a
        // slow phone, or the simulator, piles them up until the app freezes.
        // Waiting for the last one, not this one, lets both threads work at once.
        renderer.waitUntilDrawn();
        renderer.draw(moment, palette);
        if (pace.noteFrame(startedMs, performance.now()).isTooSlow) {
          setIsPhoneTooSlow(true);
          return;
        }
      }
      request = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(request);
  }, [renderer, palette, isPresent, isStill, isAppActive, stage]);
}
