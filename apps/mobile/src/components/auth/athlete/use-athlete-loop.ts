import { useEffect, useState } from 'react';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import type { AthletePalette, AthleteRenderer } from './athlete-renderer';
import { STILL_MOTION_SECONDS } from './choreography';
import { createAthleteTimeline } from './timeline';
import { useIsAppInForeground } from './use-is-app-in-foreground';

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
  const isInForeground = useIsAppInForeground();
  const [stage] = useState(createStage);

  useEffect(() => {
    if (!renderer || !isInForeground) {
      return;
    }
    if (isReduceMotionEnabled) {
      renderer.drawStill(STILL_MOTION_SECONDS, palette);
      return;
    }

    let previousMs: number | null = null;
    let restUntilMs = 0;
    let request = requestAnimationFrame(function step(nowMs) {
      stage.playedMs += Math.min(nowMs - (previousMs ?? nowMs), LONGEST_STEP_MS);
      previousMs = nowMs;
      const moment = stage.timeline.momentAt(stage.playedMs, isPresent);
      if (!moment) {
        renderer.clear();
        return;
      }
      // Frames are sent without waiting, so a slow GPU (the simulator's) would pile them
      // up until iOS kills the app as it leaves the screen. Wait for each one, then rest
      // as long as the wait took so touches still get through.
      if (performance.now() >= restUntilMs) {
        renderer.draw(moment, palette);
        const sentMs = performance.now();
        renderer.waitUntilDrawn();
        const drawnMs = performance.now();
        restUntilMs = drawnMs + (drawnMs - sentMs);
      }
      request = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(request);
  }, [renderer, palette, isPresent, isReduceMotionEnabled, isInForeground, stage]);
}
