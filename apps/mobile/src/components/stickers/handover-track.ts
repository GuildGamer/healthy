// Generated from docs/design/stickers/announcement-preview.html (Hand it over). Do not edit by hand.
// Re-export with docs/design/stickers/README.md if the preview changes, so the goat clip and the sticker stay in sync.
//
// Coordinates are points on a 360 x 740 reference screen. Scale x and y by (screen width / 360) and
// anchor to the top of the safe area; the card sits at y 196 (see HANDOVER).

/** Beats at 128 BPM. */
export const HANDOVER_BEAT_MS = 60000 / 128;

export const HANDOVER = {
  /** The goat clip (assets/mascot/handover/goat-handover.webp, 480 x 540 px, 15 fps, plays once, ends empty) covers this box. */
  goatClip: { x: 60, y: 470, width: 240, height: 270, durationMs: 1608 },
  /** The deal: the card rises 520 pt into place on the pop spring over beats 0 to 0.6. */
  card: { x: 16, y: 196, width: 328, height: 456, radius: 30, dealFromY: 520, dealBeats: 0.6 },
  /** Where the sticker comes to rest: centre, size of its 100-unit box, tilt in degrees. */
  rest: { x: 250, y: 226, size: 178, rot: 8 },
  /** The slap: Milestone haptic, confetti from the sticker (done colour + activity tone, radius 78), the settle starts. */
  slapBeat: 2.6,
  /** The card's lines come in from here, 117 ms apart; Done follows 700 ms later. */
  textBeat: 2.95,
  textStaggerMs: 117,
  /** The rarity counts down from 100 to its figure over 700 ms with ease-out quart, starting at the 5th line. */
  countDownMs: 700,
  /** The shine sweeps the sticker every 3.75 s after the slap. */
  shineEveryMs: 3750,
  /** Reduce Motion: no clip, no flight, no confetti; the finished card fades in over this, the haptic still fires. */
  reduceMotionFadeMs: 300,
} as const;

/**
 * The sticker's flight, every 1/30 s. Interpolate linearly between rows.
 * lift: 0 = stuck flat (small tight shadow), 1.5 = high off the screen (big soft shadow):
 *   shadow dx = 1.5 + lift*10, dy = 2.5 + lift*22, blur = 1.6 + lift*9, opacity = .32 - lift*.1 (in sticker units, 100 = sticker size).
 * front: false while he holds it (draw the sticker BEHIND the goat clip so his gloves wrap it), true once thrown.
 * After the last row the sticker stays at HANDOVER.rest with lift 0.
 */
export const HANDOVER_TRACK = [
  { ms: 0.0, x: 180, y: 784.4, size: 0, rot: -4, lift: 0.5, front: false },
  { ms: 33.3, x: 180, y: 784.4, size: 0, rot: -4, lift: 0.5, front: false },
  { ms: 66.7, x: 180, y: 784.4, size: 0, rot: -4, lift: 0.5, front: false },
  { ms: 100.0, x: 180, y: 784.4, size: 0, rot: -4, lift: 0.5, front: false },
  { ms: 133.3, x: 180, y: 784.4, size: 0, rot: -4, lift: 0.5, front: false },
  { ms: 166.7, x: 180, y: 705.47, size: 41.67, rot: -4, lift: 0.5, front: false },
  { ms: 200.0, x: 180, y: 622.98, size: 95.0, rot: -4, lift: 0.5, front: false },
  { ms: 233.3, x: 180, y: 560.75, size: 148.33, rot: -4, lift: 0.5, front: false },
  { ms: 266.7, x: 180, y: 517.26, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 300.0, x: 180, y: 490.15, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 333.3, x: 180, y: 476.34, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 366.7, x: 180, y: 472.32, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 400.0, x: 180, y: 474.42, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 433.3, x: 180, y: 479.08, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 466.7, x: 180, y: 483.2, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 500.0, x: 180, y: 484.4, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 533.3, x: 180, y: 484.4, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 566.7, x: 180, y: 484.4, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 600.0, x: 180, y: 484.4, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 633.3, x: 180, y: 484.4, size: 150, rot: -0.72, lift: 0.5, front: false },
  { ms: 666.7, x: 180, y: 484.4, size: 150, rot: -1.03, lift: 0.5, front: false },
  { ms: 700.0, x: 180, y: 484.4, size: 150, rot: -5.93, lift: 0.5, front: false },
  { ms: 733.3, x: 180, y: 484.4, size: 150, rot: -7.85, lift: 0.5, front: false },
  { ms: 766.7, x: 180, y: 484.54, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 800.0, x: 180, y: 488.14, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 833.3, x: 180, y: 501.67, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 866.7, x: 180, y: 514.22, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 900.0, x: 180, y: 517.32, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 933.3, x: 180, y: 458.75, size: 150, rot: -4, lift: 0.5, front: false },
  { ms: 966.7, x: 184.56, y: 424.62, size: 149.52, rot: 20.25, lift: 0.52, front: true },
  { ms: 1000.0, x: 207.24, y: 326.91, size: 149.76, rot: 140.77, lift: 0.65, front: true },
  { ms: 1033.3, x: 223.96, y: 252.93, size: 151.02, rot: 229.62, lift: 0.78, front: true },
  { ms: 1066.7, x: 235.63, y: 203.46, size: 154.19, rot: 291.64, lift: 0.91, front: true },
  { ms: 1100.0, x: 243.16, y: 177.81, size: 160.14, rot: 331.65, lift: 1.04, front: true },
  { ms: 1133.3, x: 247.45, y: 173.52, size: 169.74, rot: 354.47, lift: 1.17, front: true },
  { ms: 1166.7, x: 249.42, y: 186.29, size: 183.89, rot: 364.93, lift: 1.3, front: true },
  { ms: 1200.0, x: 249.97, y: 210.23, size: 203.45, rot: 367.86, lift: 1.43, front: true },
  { ms: 1233.3, x: 250, y: 226, size: 178.4, rot: 8, lift: 0, front: true },
  { ms: 1266.7, x: 250, y: 226, size: 161.12, rot: 8, lift: 0, front: true },
  { ms: 1300.0, x: 250, y: 226, size: 179.04, rot: 8, lift: 0, front: true },
  { ms: 1333.3, x: 250, y: 226, size: 178.47, rot: 8, lift: 0, front: true },
  { ms: 1366.7, x: 250, y: 226, size: 177.6, rot: 8, lift: 0, front: true },
  { ms: 1400.0, x: 250, y: 226, size: 178.1, rot: 8, lift: 0, front: true },
  { ms: 1433.3, x: 250, y: 226, size: 178.03, rot: 8, lift: 0, front: true },
  { ms: 1466.7, x: 250, y: 226, size: 177.97, rot: 8, lift: 0, front: true },
  { ms: 1500.0, x: 250, y: 226, size: 177.97, rot: 8, lift: 0, front: true },
  { ms: 1533.3, x: 250, y: 226, size: 177.97, rot: 8, lift: 0, front: true },
] as const;
