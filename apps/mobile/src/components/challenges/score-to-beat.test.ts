import { scoreToBeat } from './score-to-beat';

describe('scoreToBeat', () => {
  it('returns null for empty standings', () => {
    expect(scoreToBeat({ yourScore: 10, standings: [] })).toBeNull();
  });

  it('returns null when nobody has scored', () => {
    expect(
      scoreToBeat({
        yourScore: 0,
        standings: [
          { score: 0, isYou: true },
          { score: 0, isYou: false },
        ],
      }),
    ).toBeNull();
  });

  it('returns the nearest rival score strictly above you', () => {
    expect(
      scoreToBeat({
        yourScore: 20,
        standings: [
          { score: 20, isYou: true },
          { score: 50, isYou: false },
          { score: 35, isYou: false },
        ],
      }),
    ).toBe(35);
  });

  it('returns your score when you lead so beating it means a new high', () => {
    expect(
      scoreToBeat({
        yourScore: 60,
        standings: [
          { score: 60, isYou: true },
          { score: 40, isYou: false },
          { score: 55, isYou: false },
        ],
      }),
    ).toBe(60);
  });

  it('ignores tied rivals at your score when hunting the next rank', () => {
    expect(
      scoreToBeat({
        yourScore: 30,
        standings: [
          { score: 30, isYou: true },
          { score: 30, isYou: false },
          { score: 45, isYou: false },
        ],
      }),
    ).toBe(45);
  });

  it('returns your score when you are alone with a non-zero score', () => {
    expect(
      scoreToBeat({
        yourScore: 12,
        standings: [{ score: 12, isYou: true }],
      }),
    ).toBe(12);
  });
});