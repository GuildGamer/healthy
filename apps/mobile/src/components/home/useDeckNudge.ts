import { useEffect, useRef } from 'react';

/** The first slide waits for the screen to settle, so the eye is on the deck. */
export const NUDGE_FIRST_DELAY_MS = 1_800;
/** Idle time between slides, so it reads as a hint and not a loop. */
export const NUDGE_REPEAT_MS = 8_000;
/** A member who has not swiped yet is shown this many times per visit, then left alone. */
export const NUDGE_MAX_PER_VISIT = 3;

/**
 * Now and then slides the top card a little, to show a card behind it and that
 * it can be swiped. Stops for good the visit it is switched off, which is when
 * the member swipes.
 */
export function useDeckNudge(isEnabled: boolean, nudge: () => void): void {
  const nudgeRef = useRef(nudge);
  nudgeRef.current = nudge;

  useEffect(() => {
    if (!isEnabled) {
      return;
    }

    let nudgesShown = 0;
    let timeoutId: ReturnType<typeof setTimeout>;

    function scheduleNext(delayMs: number) {
      timeoutId = setTimeout(() => {
        nudgeRef.current();
        nudgesShown += 1;
        if (nudgesShown < NUDGE_MAX_PER_VISIT) {
          scheduleNext(NUDGE_REPEAT_MS);
        }
      }, delayMs);
    }

    scheduleNext(NUDGE_FIRST_DELAY_MS);
    return () => clearTimeout(timeoutId);
  }, [isEnabled]);
}
