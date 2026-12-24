import { useEffect, useState } from 'react';
import { useReduceMotion } from '@/lib/use-reduce-motion';

const FRAME_MS = 32;

/**
 * Counts from 100% down to `share`, slowing as it lands (ease-out quart).
 * Reduce Motion snaps to the final figure.
 */
export function useRarityCountdown(
  share: number | null,
  active: boolean,
  durationMs: number,
): number | null {
  const reduceMotion = useReduceMotion();
  const [value, setValue] = useState<number | null>(share);

  useEffect(() => {
    if (share == null) {
      setValue(null);
      return;
    }

    if (!active || reduceMotion) {
      setValue(share);
      return;
    }

    let cancelled = false;
    let elapsed = 0;
    setValue(1);

    const tick = () => {
      if (cancelled) {
        return;
      }

      elapsed = Math.min(durationMs, elapsed + FRAME_MS);
      const progress = elapsed / durationMs;
      const eased = 1 - (1 - progress) ** 4;
      setValue(1 + (share - 1) * eased);

      if (progress >= 1) {
        setValue(share);
        return;
      }

      timer = setTimeout(tick, FRAME_MS);
    };

    let timer: ReturnType<typeof setTimeout> = setTimeout(tick, FRAME_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, durationMs, reduceMotion, share]);

  return value;
}
