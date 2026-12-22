/**
 * Beatset motion values, shared by the app and brand films. Every moment keeps
 * its own timing; what they share is the 128 BPM grid. Moving a value here
 * must not change it: a new feel is a design decision, not a refactor.
 */

/** One beat at 128 BPM. Splash, celebration and feedback land on this grid. */
export const BEAT_MS = 60000 / 128;

/** Half a beat: the gap between the two hits of a Milestone. */
export const HALF_BEAT_MS = BEAT_MS / 2;

/** A quarter beat: the gap between items arriving one after another. */
export const stagger = Math.round(BEAT_MS / 4);

/**
 * The springy arrival: 420 ms, damping ratio 0.6, a little overshoot (~9%).
 * Reanimated `withSpring` config: Reanimated works out the physics from the
 * duration and the ratio, so the pop always takes the designed time.
 * A timing fallback can use `duration.fill` (420 ms).
 */
export const popSpring = {
  duration: 420,
  dampingRatio: 0.6,
} as const;

export const duration = {
  /** A face bumps. */
  bump: 180,
  /** The splash handoff fade, and the Reduce Motion exit fade. */
  nativeFade: 220,
  /** A sheet rises. */
  sheetIn: 260,
  /** A tick pops. */
  pop: 280,
  /** A streak number rolls. */
  roll: 320,
  /** A card deals in or springs back (damping ratio 0.95). */
  deal: 350,
  /** A refused action shakes once. */
  shake: 350,
  /** A progress bar fills; a card flips to its done face; a notice eases in. */
  fill: 420,
  /** A total counts up, accelerating. */
  countUp: 900,
  /** Confetti falls, then is gone. */
  confetti: 950,
  /** How long a done face stays when there is nothing to share. */
  doneFace: 1400,
  /** How long a toast stays before it leaves by itself. */
  toastHold: 4000,
} as const;

/**
 * The app's curves as CSS cubic-bezier control points, for surfaces outside
 * React Native (brand films, the web). The app itself uses Reanimated's
 * matching `Easing` functions.
 */
export const easing = {
  /** Out cubic: the default for anything arriving. */
  out: [0.33, 1, 0.68, 1],
  /** In quad: something leaving, a crouch before a burst. */
  in: [0.11, 0, 0.5, 0],
  /** In-out cubic: a move between two resting places. */
  inOut: [0.65, 0, 0.35, 1],
} as const;
