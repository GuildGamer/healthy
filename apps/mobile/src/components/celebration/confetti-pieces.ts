import { CONFETTI_GRAVITY, CONFETTI_MS } from './constants';

export type ConfettiPiece = {
  id: string;
  color: string;
  /** Start offset from the burst origin, in points. */
  x: number;
  y: number;
  /** Initial velocity. */
  vx: number;
  vy: number;
  /** Rotation at launch, degrees. */
  rotation: number;
  /** Spin per millisecond. */
  spin: number;
  width: number;
  height: number;
};

export function seeded(seed: number): () => number {
  let state = seed % 2147483647;
  if (state <= 0) {
    state += 2147483646;
  }
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

/**
 * Pure particle layout for a burst. Colours alternate through the palette so a
 * cheer of six still shows both brand and activity colour.
 */
export function buildConfettiPieces(input: {
  count: number;
  colors: readonly string[];
  seed: number;
  power?: number;
  spread?: number;
}): ConfettiPiece[] {
  const random = seeded(input.seed);
  const power = input.power ?? 1;
  const spread = input.spread ?? Math.PI * 0.9;
  const palette = input.colors.length > 0 ? input.colors : ['#3DDC97'];

  return Array.from({ length: input.count }, (_, index) => {
    const angle = -Math.PI / 2 + (random() - 0.5) * spread;
    const speed = (2.4 + random() * 2.8) * power;
    return {
      id: `p${index}`,
      color: palette[index % palette.length] ?? palette[0]!,
      x: (random() - 0.5) * 8,
      y: (random() - 0.5) * 4,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      rotation: random() * 360,
      spin: (random() - 0.5) * 0.8,
      width: 4 + random() * 4,
      height: 6 + random() * 6,
    };
  });
}

/** Position of a piece at `elapsed` ms after the burst. */
export function confettiPose(piece: ConfettiPiece, elapsed: number): {
  x: number;
  y: number;
  rotation: number;
  opacity: number;
} {
  'worklet';
  const t = Math.min(Math.max(elapsed, 0), CONFETTI_MS);
  const fadeStart = CONFETTI_MS * 0.55;
  const opacity = t < fadeStart ? 1 : 1 - (t - fadeStart) / (CONFETTI_MS - fadeStart);

  return {
    x: piece.x + piece.vx * t,
    y: piece.y + piece.vy * t + 0.5 * CONFETTI_GRAVITY * t * t,
    rotation: piece.rotation + piece.spin * t,
    opacity: Math.max(0, opacity),
  };
}
