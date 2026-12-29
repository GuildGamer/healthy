/** Longer than this to draw one frame means the phone is not keeping up. */
const SLOW_FRAME_MS = 8;
/** Under this many frames a second, over this long, twice running, he stutters. */
const FEWEST_FRAMES_A_SECOND = 12;
const WINDOW_MS = 2000;
const POOR_WINDOWS_ALLOWED = 1;

export interface FramePace {
  /** False while the app is owed time after a slow frame. */
  isReadyAt: (nowMs: number) => boolean;
  /** Notes a frame, and says whether the phone is too slow to show him moving. */
  noteFrame: (startedMs: number, finishedMs: number) => { isTooSlow: boolean };
}

/** Keeps drawing from crowding out taps, and notices a phone that cannot keep up at all. */
export function createFramePace(): FramePace {
  let restUntilMs = 0;
  let windowStartMs: number | null = null;
  let framesInWindow = 0;
  let poorWindows = 0;

  return {
    isReadyAt: (nowMs) => nowMs >= restUntilMs,
    noteFrame(startedMs, finishedMs) {
      const tookMs = finishedMs - startedMs;
      restUntilMs = tookMs > SLOW_FRAME_MS ? finishedMs + tookMs : 0;

      windowStartMs ??= startedMs;
      framesInWindow += 1;
      const windowMs = finishedMs - windowStartMs;
      if (windowMs >= WINDOW_MS) {
        const isPoor = (framesInWindow * 1000) / windowMs < FEWEST_FRAMES_A_SECOND;
        poorWindows = isPoor ? poorWindows + 1 : 0;
        windowStartMs = finishedMs;
        framesInWindow = 0;
      }
      return { isTooSlow: poorWindows > POOR_WINDOWS_ALLOWED };
    },
  };
}
