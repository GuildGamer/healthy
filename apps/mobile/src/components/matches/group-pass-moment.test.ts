import { detectRankPass } from './group-pass-moment';

describe('detectRankPass', () => {
  it('fires when rank improves', () => {
    expect(detectRankPass(4, 2)).toEqual({ previousRank: 4, nextRank: 2 });
  });

  it('ignores same or worse rank', () => {
    expect(detectRankPass(2, 2)).toBeNull();
    expect(detectRankPass(2, 5)).toBeNull();
    expect(detectRankPass(null, 2)).toBeNull();
  });
});