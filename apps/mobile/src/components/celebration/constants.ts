import { duration } from '@product/brand';
import { FEEDBACK_HALF_BEAT_MS } from '@/lib/feedback-tempo';

/** Confetti falls for under a second, then is gone. */
export const CONFETTI_MS = duration.confetti;

/** A full Milestone burst. */
export const CONFETTI_BURST_COUNT = 18;

/** A light cheer from a friend's face. */
export const CONFETTI_CHEER_COUNT = 6;

export const CONFETTI_GRAVITY = 0.0018;

export const ROLL_MS = duration.roll;

export const COUNT_UP_MS = duration.countUp;

export const POP_MS = duration.pop;

export const BUMP_MS = duration.bump;

export const BUILD_UP_FILL_MS = duration.fill;

export const BUILD_UP_SWELL_MS = 220;

export const HALF_BEAT_MS = FEEDBACK_HALF_BEAT_MS;
