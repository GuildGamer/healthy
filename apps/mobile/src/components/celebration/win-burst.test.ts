import { WIN_BURST_COLORS, WIN_BURST_MS } from './constants';
import { buildWinBurst, winBurstPose, type WinBurstShot } from './win-burst';

const FLOOR = 874;
const shots: WinBurstShot[] = [
  { x: 195, y: 510, aim: -90, spread: 50, count: 76, speed: [800, 2450], delayMs: 0 },
  { x: -6, y: 600, aim: -62, spread: 24, count: 20, speed: [1250, 2350], delayMs: 469 },
];

describe('win burst', () => {
  const pieces = buildWinBurst({ shots, seed: 7 });

  it('throws every piece, in all the colours, mostly behind the people', () => {
    expect(pieces).toHaveLength(96);
    expect(new Set(pieces.map((piece) => piece.color))).toEqual(new Set(WIN_BURST_COLORS));
    const front = pieces.filter((piece) => piece.isFront).length;
    expect(front).toBeGreaterThan(8);
    expect(front).toBeLessThan(40);
  });

  it('is the same burst for the same seed', () => {
    expect(buildWinBurst({ shots, seed: 7 })).toEqual(pieces);
  });

  it('goes up, comes down, and has left the screen by the end', () => {
    for (const piece of pieces) {
      const rising = winBurstPose(piece, piece.delay * 1000 + 200);
      expect(rising.y).toBeLessThan(piece.y);
      expect(winBurstPose(piece, WIN_BURST_MS).y).toBeGreaterThan(FLOOR);
    }
  });

  it('waits for its own moment', () => {
    const late = pieces.find((piece) => piece.delay > 0.4)!;
    expect(winBurstPose(late, 300)).toMatchObject({ isFlying: false, y: late.y });
  });
});
