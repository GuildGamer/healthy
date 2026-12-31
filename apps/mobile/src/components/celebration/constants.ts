import { duration } from '@product/brand';
import { FEEDBACK_HALF_BEAT_MS } from '@/lib/feedback-tempo';

/** Confetti falls for under a second, then is gone. */
export const CONFETTI_MS = duration.confetti;

/** A full Milestone burst. */
export const CONFETTI_BURST_COUNT = 18;

/** A light cheer from a friend's face. */
export const CONFETTI_CHEER_COUNT = 6;

export const CONFETTI_GRAVITY = 0.0018;

/** Winning a challenge: every piece has left the screen by now. */
export const WIN_BURST_MS = 5400;

/**
 * Real confetti colours, the same whatever the activity. A list of its own, so
 * retiring an activity colour never thins it out.
 */
export const WIN_BURST_COLORS = [
  '#3DDC97',
  '#F5BC42',
  '#E47DB3',
  '#4E8FE0',
  '#E0765C',
  '#998CEA',
  '#4EC3D0',
  '#F4F7FB',
] as const;

export const ROLL_MS = duration.roll;

export const COUNT_UP_MS = duration.countUp;

export const POP_MS = duration.pop;

export const BUMP_MS = duration.bump;

export const BUILD_UP_FILL_MS = duration.fill;

export const BUILD_UP_SWELL_MS = 220;

export const HALF_BEAT_MS = FEEDBACK_HALF_BEAT_MS;
