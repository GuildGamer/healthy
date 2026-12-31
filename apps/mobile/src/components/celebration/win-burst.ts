import { WIN_BURST_COLORS } from './constants';
import { seeded } from './confetti-pieces';

export type WinBurstShape = { width: number; height: number; radius: number };

/** One piece of paper. Lengths in points, times in seconds. */
export type WinBurstPiece = WinBurstShape & {
  id: string;
  color: string;
  /** When it leaves, after the burst starts. */
  delay: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Air: it launches fast, slows, then drifts down at `gravity / drag`. */
  drag: number;
  gravity: number;
  sway: number;
  swayRate: number;
  swayPhase: number;
  /** Degrees at launch, and per second. */
  angle: number;
  tumbleX: number;
  tumbleY: number;
  /** Falls in front of the people; the rest fall behind them. */
  isFront: boolean;
};

export type WinBurstShot = {
  x: number;
  y: number;
  /** Degrees, -90 is straight up. */
  aim: number;
  spread: number;
  count: number;
  speed: readonly [slowest: number, fastest: number];
  delayMs: number;
};

const FRONT_SHARE = 0.22;
const SWAY_IN_SECONDS = 0.9;

function shapeFor(pick: number, scale: number): WinBurstShape {
  if (pick < 0.18) {
    return { width: 8 * scale, height: 8 * scale, radius: 4 * scale };
  }
  if (pick < 0.34) {
    return { width: 4 * scale, height: 19 * scale, radius: 2 };
  }
  if (pick < 0.55) {
    return { width: 9 * scale, height: 9 * scale, radius: 2 };
  }
  return { width: 7 * scale, height: 13 * scale, radius: 2 };
}

/** Real confetti: mixed colours and sizes, thrown from one or more points. */
export function buildWinBurst({
  shots,
  seed,
  power = 1,
  colors = WIN_BURST_COLORS,
}: {
  shots: readonly WinBurstShot[];
  seed: number;
  /** 1 on an 844pt tall screen. */
  power?: number;
  colors?: readonly string[];
}): WinBurstPiece[] {
  const random = seeded(seed);
  const between = (low: number, high: number) => low + random() * (high - low);

  return shots.flatMap((shot, shotIndex) =>
    Array.from({ length: shot.count }, (_, index): WinBurstPiece => {
      // Two rolls lean towards the middle of the throw, so it reads as a plume.
      const lean = random() + random() - 1;
      const aim = ((shot.aim + lean * shot.spread) * Math.PI) / 180;
      const speed = between(shot.speed[0], shot.speed[1]) * power;
      const isFront = random() < FRONT_SHARE;
      return {
        ...shapeFor(random(), isFront ? 1.7 : between(0.95, 1.3)),
        id: `${shotIndex}-${index}`,
        color: colors[Math.floor(random() * colors.length)] ?? WIN_BURST_COLORS[0],
        delay: (shot.delayMs + between(0, 45)) / 1000,
        x: shot.x + between(-14, 14),
        y: shot.y,
        vx: Math.cos(aim) * speed,
        vy: Math.sin(aim) * speed,
        drag: between(2.3, 3.1),
        gravity: between(680, 980) * (isFront ? 1.25 : 1) * power,
        sway: between(5, 17),
        swayRate: between(2.2, 4.6),
        swayPhase: between(0, Math.PI * 2),
        angle: between(0, 180),
        tumbleX: (random() < 0.5 ? -1 : 1) * between(280, 560),
        tumbleY: between(-240, 240),
        isFront,
      };
    }),
  );
}

export type WinBurstPose = {
  x: number;
  y: number;
  rotateX: number;
  rotateY: number;
  isFlying: boolean;
};

/** Where a piece is `elapsedMs` after the burst: thrown, slowed by the air, then falling. */
export function winBurstPose(piece: WinBurstPiece, elapsedMs: number): WinBurstPose {
  'worklet';
  const t = Math.max(elapsedMs / 1000 - piece.delay, 0);
  const { drag, gravity } = piece;
  const slowed = (1 - Math.exp(-drag * t)) / drag;
  const fall = gravity / drag;
  const sway =
    Math.sin(piece.swayPhase + t * piece.swayRate) * piece.sway * Math.min(t / SWAY_IN_SECONDS, 1);

  return {
    x: piece.x + piece.vx * slowed + sway,
    y: piece.y + (piece.vy - fall) * slowed + fall * t,
    rotateX: piece.tumbleX * t,
    rotateY: piece.tumbleY * t,
    isFlying: t > 0,
  };
}
