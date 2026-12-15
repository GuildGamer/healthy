import { useEffect, useRef, useState } from 'react';
import { playBuildUpHaptic, playDoneHaptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { COUNT_UP_MS } from './constants';

function easeInQuad(t: number): number {
  return t * t;
}

type UseCountUpOptions = {
  to: number;
  /** When false, stays at 0 until armed. */
  active?: boolean;
  durationMs?: number;
  /** Buzzes through the build-up and lands Done when the count finishes. */
  withHaptics?: boolean;
};

const FRAME_MS = 32;

/**
 * Counts from 0 to `to`, speeding up as it climbs. With Reduce Motion it
 * snaps to the final value.
 */
export function useCountUp({
  to,
  active = true,
  durationMs = COUNT_UP_MS,
  withHaptics = false,
}: UseCountUpOptions): number {
  const reduceMotion = useReduceMotion();
  const [value, setValue] = useState(active ? (reduceMotion ? to : 0) : 0);
  const lastLevel = useRef(0);
  const playedDone = useRef(false);

  useEffect(() => {
    if (!active) {
      setValue(0);
      lastLevel.current = 0;
      playedDone.current = false;
      return;
    }

    if (reduceMotion) {
      setValue(to);
      if (withHaptics && !playedDone.current) {
        playedDone.current = true;
        void playDoneHaptic();
      }
      return;
    }

    let cancelled = false;
    let elapsed = 0;
    lastLevel.current = 0;
    playedDone.current = false;
    setValue(0);

    const tick = () => {
      if (cancelled) {
        return;
      }

      elapsed = Math.min(durationMs, elapsed + FRAME_MS);
      const progress = elapsed / durationMs;
      const next = Math.round(to * easeInQuad(progress));
      setValue(next);

      if (withHaptics && to > 0) {
        const fraction = next / to;
        const level = Math.floor(fraction * 4);
        if (level > lastLevel.current) {
          lastLevel.current = level;
          void playBuildUpHaptic(fraction);
        }
      }

      if (progress >= 1) {
        setValue(to);
        if (withHaptics && !playedDone.current) {
          playedDone.current = true;
          void playDoneHaptic();
        }
        return;
      }

      timer = setTimeout(tick, FRAME_MS);
    };

    let timer: ReturnType<typeof setTimeout> = setTimeout(tick, FRAME_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, durationMs, reduceMotion, to, withHaptics]);

  return value;
}
