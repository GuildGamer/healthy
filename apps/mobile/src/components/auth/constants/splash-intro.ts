import { BEAT_MS, duration } from '@product/brand';

/**
 * Cross-fade out of the native splash, covering the handoff frame. iOS only —
 * Android cuts, which is unnoticeable because the icon does not move across it.
 */
export const NATIVE_SPLASH_FADE_MS = duration.nativeFade;

/**
 * The splash fails open: this long after the native splash hides it leaves
 * whether or not launch has settled, so a hung request shows the screen's own
 * loading or offline state instead of a splash that never ends.
 */
export const SPLASH_MAX_HOLD_MS = 4000;

/** With Reduce Motion the finished icon simply fades out over this. */
export const SPLASH_EXIT_FADE_MS = duration.nativeFade;

/** Every beat of the strike and the burst is a fraction of this one tempo. */
export const SPLASH_BEAT_MS = BEAT_MS;

/** When each part of the strike lands, in beats after the native splash hides. */
export const SPLASH_STRIKE_BEATS = {
  /** The whole b is only seen for the crouch before the bolt starts. */
  slashStart: 0.05,
  /** Early enough that the hit lands before the native fade is fully gone. */
  impact: 0.28,
  wordStart: 0.9,
  /** After this the icon rests until launch is ready. */
  introEnd: 1.55,
} as const;

export const SPLASH_CROUCH_SCALE = 0.96;
/** How long the tile wobbles after the hit, and how hard it stretches. */
export const SPLASH_IMPACT_SETTLE_BEATS = 0.9;
export const SPLASH_IMPACT_STRETCH_X = 0.08;
export const SPLASH_IMPACT_SQUASH_Y = 0.04;

export const SPLASH_WORD_ENTRANCE_BEATS = 0.5;
export const SPLASH_WORD_RISE = 14;

/** The burst starts on a half-beat so it stays on the strike's grid. */
export const SPLASH_BURST_SNAP_BEATS = 0.5;
export const SPLASH_BURST_CROUCH_BEATS = 0.5;
export const SPLASH_BURST_CROUCH_SCALE = 0.9;
export const SPLASH_BURST_GROW_BEATS = 0.55;
/** Large enough that the tile-shaped window clears every phone screen. */
export const SPLASH_BURST_SCALE = 16;

/** The icon at dead centre, where the native splash leaves it. */
export const SPLASH_ICON_SIZE = 104;
/** The logo lettering under the icon; its width follows from this height. */
export const SPLASH_WORDMARK_HEIGHT = 30;

/** Matches the rounded corners baked into splash-icon.png. */
export const SPLASH_ICON_RADIUS = 23;

/** Places the mark inside the tile the way splash-icon.png does. */
export const SPLASH_MARK_OFFSET = { x: 16.2, y: 21 } as const;
export const SPLASH_MARK_SCALE = 0.3727;

/**
 * The bolt sweeps along its own heading, from its zigzag foot to past its tip,
 * in mark coordinates. Behind the front is the finished mark; ahead of it the
 * whole b, so the bolt cuts through the bowl as it passes.
 */
export const SPLASH_SWEEP = {
  origin: { x: 72, y: 108 },
  angleDeg: -24,
  start: -12,
  length: 160,
  /** The whole b overlaps the finished mark by this much, so no hairline shows at the front. */
  seam: 0.75,
} as const;
