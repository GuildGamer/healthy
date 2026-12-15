import { buildConfettiPieces, confettiPose } from './confetti-pieces';
import { CONFETTI_MS } from './constants';

describe('confetti-pieces', () => {
  it('builds a deterministic burst from a seed', () => {
    const a = buildConfettiPieces({ count: 6, colors: ['#a', '#b'], seed: 42 });
    const b = buildConfettiPieces({ count: 6, colors: ['#a', '#b'], seed: 42 });
    expect(a).toEqual(b);
    expect(a).toHaveLength(6);
    expect(a.map((piece) => piece.color)).toEqual(['#a', '#b', '#a', '#b', '#a', '#b']);
  });

  it('fades out by the end of the burst', () => {
    const [piece] = buildConfettiPieces({ count: 1, colors: ['#a'], seed: 1 });
    expect(piece).toBeDefined();
    expect(confettiPose(piece!, 0).opacity).toBe(1);
    expect(confettiPose(piece!, CONFETTI_MS).opacity).toBe(0);
  });
});
